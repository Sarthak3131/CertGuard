import { afterAll, beforeEach, describe, expect, test, vi } from 'vitest';
import mongoose from 'mongoose';
import request from 'supertest';

vi.mock('../models/Domain.js', () => ({
  Domain: {
    findById: vi.fn(),
    find: vi.fn(),
    findOneAndUpdate: vi.fn(),
  },
}));

vi.mock('../models/Certificate.js', () => ({
  Certificate: { find: vi.fn() },
}));

vi.mock('../models/RenewalHistory.js', () => ({
  RenewalHistory: {
    create: vi.fn(),
    find: vi.fn(),
    countDocuments: vi.fn(),
  },
}));

import { Domain } from '../models/Domain.js';
import { Certificate } from '../models/Certificate.js';
import { RenewalHistory } from '../models/RenewalHistory.js';
import { createApp } from '../app.js';

const app = createApp();
const id = '507f1f77bcf86cd799439011';
const originalReadyState = mongoose.connection.readyState;
const domain = {
  _id: id,
  name: 'example.com',
  expiryDate: new Date('2035-01-01T00:00:00.000Z'),
  environment: 'production',
  autoRenewal: false,
};
const renewedExpiry = new Date('2036-01-01T00:00:00.000Z');
const session = {
  withTransaction: vi.fn(),
  endSession: vi.fn().mockResolvedValue(undefined),
};

function domainQuery(value) {
  return {
    session: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(value),
  };
}

function renewalQuery(value) {
  return {
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(value),
  };
}

function selectedQuery(value) {
  return {
    select: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(value),
  };
}

describe('renewal history API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mongoose.connection.readyState = 1;
    session.withTransaction.mockImplementation(async (work) => work());
    vi.spyOn(mongoose, 'startSession').mockResolvedValue(session);
    Domain.findById.mockReturnValue(domainQuery(domain));
    Domain.find.mockReturnValue(selectedQuery([{ _id: id, name: 'example.com' }]));
    Certificate.find.mockReturnValue(selectedQuery([{ _id: '607f1f77bcf86cd799439012', hostname: 'api.example.com' }]));
    Domain.findOneAndUpdate.mockResolvedValue({ ...domain, expiryDate: renewedExpiry });
    RenewalHistory.create.mockResolvedValue([{
      _id: 'renewal-1',
      domainId: id,
      previousExpiryDate: domain.expiryDate,
      newExpiryDate: renewedExpiry,
      source: 'manual-confirmation',
    }]);
  });

  test('records a domain renewal transactionally with the previous and new expiry', async () => {
    const response = await request(app)
      .post(`/api/domains/${id}/renewals`)
      .send({ newExpiryDate: renewedExpiry.toISOString(), notes: 'Registrar confirmation received' });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      domain: { name: 'example.com', expiryDate: renewedExpiry.toISOString() },
      renewal: { source: 'manual-confirmation', previousExpiryDate: domain.expiryDate.toISOString() },
    });
    expect(Domain.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: id, expiryDate: domain.expiryDate },
      { $set: { expiryDate: renewedExpiry } },
      expect.objectContaining({ session, new: true, runValidators: true }),
    );
    expect(RenewalHistory.create).toHaveBeenCalledWith([expect.objectContaining({
      domainId: id,
      previousExpiryDate: domain.expiryDate,
      newExpiryDate: renewedExpiry,
      source: 'manual-confirmation',
      notes: 'Registrar confirmation received',
    })], { session });
    expect(session.withTransaction).toHaveBeenCalledOnce();
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  test('rejects expired dates and dates that do not extend the current expiry', async () => {
    const expired = await request(app)
      .post(`/api/domains/${id}/renewals`)
      .send({ newExpiryDate: '2020-01-01T00:00:00.000Z' });
    const notExtended = await request(app)
      .post(`/api/domains/${id}/renewals`)
      .send({ newExpiryDate: '2034-01-01T00:00:00.000Z' });

    expect(expired.status).toBe(400);
    expect(notExtended.status).toBe(400);
    expect(Domain.findOneAndUpdate).not.toHaveBeenCalled();
    expect(RenewalHistory.create).not.toHaveBeenCalled();
  });

  test('returns not found without creating history for a missing domain', async () => {
    Domain.findById.mockReturnValue(domainQuery(null));

    const response = await request(app)
      .post(`/api/domains/${id}/renewals`)
      .send({ newExpiryDate: renewedExpiry.toISOString() });

    expect(response.status).toBe(404);
    expect(RenewalHistory.create).not.toHaveBeenCalled();
  });

  test('a repeated request cannot create a duplicate renewal after the expiry has advanced', async () => {
    const updatedDomain = { ...domain, expiryDate: renewedExpiry };
    Domain.findById
      .mockReturnValueOnce(domainQuery(domain))
      .mockReturnValueOnce(domainQuery(updatedDomain));
    const first = await request(app)
      .post(`/api/domains/${id}/renewals`)
      .send({ newExpiryDate: renewedExpiry.toISOString() });
    const duplicate = await request(app)
      .post(`/api/domains/${id}/renewals`)
      .send({ newExpiryDate: renewedExpiry.toISOString() });

    expect(first.status).toBe(201);
    expect(duplicate.status).toBe(400);
    expect(RenewalHistory.create).toHaveBeenCalledOnce();
  });

  test('falls back to guarded persistence when MongoDB does not support transactions', async () => {
    session.withTransaction.mockRejectedValueOnce(Object.assign(
      new Error('Transaction numbers are only allowed on a replica set member or mongos'),
      { code: 20 },
    ));

    const response = await request(app)
      .post(`/api/domains/${id}/renewals`)
      .send({ newExpiryDate: renewedExpiry.toISOString() });

    expect(response.status).toBe(201);
    expect(Domain.findOneAndUpdate).toHaveBeenCalledTimes(1);
    expect(RenewalHistory.create).toHaveBeenCalledOnce();
  });

  test('compensates the domain expiry when non-transactional history persistence fails', async () => {
    session.withTransaction.mockRejectedValueOnce(Object.assign(
      new Error('Transaction numbers are only allowed on a replica set member or mongos'),
      { code: 20 },
    ));
    RenewalHistory.create.mockRejectedValueOnce({ code: 11000 });

    const response = await request(app)
      .post(`/api/domains/${id}/renewals`)
      .send({ newExpiryDate: renewedExpiry.toISOString() });

    expect(response.status).toBe(409);
    expect(Domain.findOneAndUpdate).toHaveBeenCalledTimes(2);
    expect(Domain.findOneAndUpdate.mock.calls[1][0]).toEqual({ _id: id, expiryDate: renewedExpiry });
    expect(Domain.findOneAndUpdate.mock.calls[1][1]).toEqual({
      $set: { expiryDate: domain.expiryDate },
    });
  });

  test('lists renewals with resource filters, newest-first order, and pagination', async () => {
    const row = {
      _id: 'renewal-2',
      domainId: id,
      previousExpiryDate: domain.expiryDate,
      newExpiryDate: renewedExpiry,
      timestamp: new Date('2035-01-02T00:00:00.000Z'),
    };
    RenewalHistory.find.mockReturnValue(renewalQuery([row]));
    RenewalHistory.countDocuments.mockResolvedValue(1);

    const response = await request(app)
      .get(`/api/renewals?resourceType=domain&resourceId=${id}&page=2&limit=5`);

    expect(response.status).toBe(200);
    expect(response.body.data[0]).toMatchObject({
      resourceType: 'domain',
      resourceId: id,
      resourceName: 'example.com',
    });
    expect(response.body.pagination).toEqual({ page: 2, limit: 5, total: 1 });
    expect(RenewalHistory.find).toHaveBeenCalledWith({ domainId: id });
    expect(RenewalHistory.find.mock.results[0].value.sort).toHaveBeenCalledWith({ timestamp: -1 });

    const certificateId = '607f1f77bcf86cd799439012';
    RenewalHistory.find.mockReturnValue(renewalQuery([{
      ...row,
      domainId: undefined,
      certificateId,
    }]));
    RenewalHistory.countDocuments.mockResolvedValue(1);
    const certificateResponse = await request(app)
      .get(`/api/renewals?resourceType=certificate&resourceId=${certificateId}`);
    expect(RenewalHistory.find).toHaveBeenLastCalledWith({ certificateId });
    expect(certificateResponse.body.data[0]).toMatchObject({
      resourceType: 'certificate',
      resourceId: certificateId,
      resourceName: 'api.example.com',
    });
  });
});

afterAll(() => {
  mongoose.connection.readyState = originalReadyState;
  vi.restoreAllMocks();
});
