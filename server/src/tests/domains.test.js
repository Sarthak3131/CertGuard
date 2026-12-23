import { afterAll, beforeEach, describe, expect, test, vi } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';

vi.mock('../models/Domain.js', () => ({
  Domain: {
    find: vi.fn(),
    countDocuments: vi.fn(),
    create: vi.fn(),
    findById: vi.fn(),
    findByIdAndUpdate: vi.fn(),
    findByIdAndDelete: vi.fn(),
  },
}));

vi.mock('../models/Certificate.js', () => ({
  Certificate: { exists: vi.fn() },
}));

vi.mock('../models/RenewalHistory.js', () => ({
  RenewalHistory: { exists: vi.fn() },
}));

import { Domain } from '../models/Domain.js';
import { Certificate } from '../models/Certificate.js';
import { RenewalHistory } from '../models/RenewalHistory.js';
import { createApp } from '../app.js';

const app = createApp();
const id = '507f1f77bcf86cd799439011';
const originalReadyState = mongoose.connection.readyState;
const domainDocument = {
  _id: id,
  name: 'example.com',
  expiryDate: new Date('2035-01-01T00:00:00.000Z'),
  environment: 'production',
  autoRenewal: false,
};

function leanQuery(value) {
  return { lean: vi.fn().mockResolvedValue(value) };
}

describe('Domain API', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mongoose.connection.readyState = 1;
  });

  test('lists domains with escaped search, filters, sorting, and pagination', async () => {
    const query = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValue([domainDocument]),
    };
    Domain.find.mockReturnValue(query);
    Domain.countDocuments.mockResolvedValue(1);

    const response = await request(app)
      .get('/api/domains?q=example.com&environment=production&autoRenewal=true&sort=expiryDate&order=desc');

    expect(response.status).toBe(200);
    expect(response.body.data[0]).toMatchObject({ name: 'example.com', expiryStatus: 'Healthy' });
    expect(response.body.pagination).toEqual({ page: 1, limit: 25, total: 1 });
    expect(Domain.find).toHaveBeenCalledWith(expect.objectContaining({
      environment: 'production',
      autoRenewal: true,
    }));
    const search = Domain.find.mock.calls[0][0].$or[0].name;
    expect(search.test('example.com')).toBe(true);
    expect(search.test('exampleXcom')).toBe(false);
    expect(query.sort).toHaveBeenCalledWith({ expiryDate: -1 });
  });

  test('creates a normalized domain', async () => {
    Domain.create.mockImplementation(async (fields) => ({ ...fields, _id: id }));

    const response = await request(app).post('/api/domains').send({
      name: ' EXAMPLE.COM. ',
      expiryDate: '2035-01-01T00:00:00.000Z',
      environment: 'production',
    });

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      _id: id,
      name: 'example.com',
      autoRenewal: false,
      expiryStatus: 'Healthy',
    });
  });

  test('rejects invalid domain input', async () => {
    const response = await request(app).post('/api/domains').send({
      name: 'invalid domain',
      expiryDate: '2035-01-01T00:00:00.000Z',
      environment: 'production',
    });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Validation failed.');
    expect(Domain.create).not.toHaveBeenCalled();
  });

  test('maps unique-index conflicts to HTTP 409', async () => {
    Domain.create.mockRejectedValue({ code: 11000 });

    const response = await request(app).post('/api/domains').send({
      name: 'example.com',
      expiryDate: '2035-01-01T00:00:00.000Z',
      environment: 'production',
    });

    expect(response.status).toBe(409);
  });

  test('maps Mongoose validation failures to HTTP 400 without echoing values', async () => {
    Domain.create.mockRejectedValue({
      name: 'ValidationError',
      errors: { name: { message: 'Rejected user-provided value' } },
    });

    const response = await request(app).post('/api/domains').send({
      name: 'example.com',
      expiryDate: '2035-01-01T00:00:00.000Z',
      environment: 'production',
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      error: 'Validation failed.',
      details: [{ path: 'name' }],
    });
    expect(JSON.stringify(response.body)).not.toContain('Rejected user-provided value');
  });

  test('gets a domain and returns 404 when it does not exist', async () => {
    Domain.findById.mockReturnValueOnce(leanQuery(domainDocument))
      .mockReturnValueOnce(leanQuery(null));

    const found = await request(app).get(`/api/domains/${id}`);
    const missing = await request(app).get(`/api/domains/${id}`);

    expect(found.status).toBe(200);
    expect(found.body.data.name).toBe('example.com');
    expect(missing.status).toBe(404);
  });

  test('rejects invalid IDs and patches existing domains', async () => {
    const invalid = await request(app).patch('/api/domains/not-an-id').send({ notes: 'updated' });
    Domain.findByIdAndUpdate.mockReturnValue(leanQuery({
      ...domainDocument,
      notes: 'updated',
    }));
    const updated = await request(app).patch(`/api/domains/${id}`).send({ notes: 'updated' });

    expect(invalid.status).toBe(400);
    expect(updated.status).toBe(200);
    expect(updated.body.data.notes).toBe('updated');
    expect(Domain.findByIdAndUpdate).toHaveBeenCalledWith(id, { notes: 'updated' }, {
      new: true,
      runValidators: true,
    });
  });

  test('prevents deleting domains with certificate or renewal records', async () => {
    Certificate.exists.mockResolvedValue({ _id: id });
    RenewalHistory.exists.mockResolvedValue(null);

    const response = await request(app).delete(`/api/domains/${id}`);

    expect(response.status).toBe(409);
    expect(Domain.findByIdAndDelete).not.toHaveBeenCalled();
  });

  test('deletes a domain with no dependent records', async () => {
    Certificate.exists.mockResolvedValue(null);
    RenewalHistory.exists.mockResolvedValue(null);
    Domain.findByIdAndDelete.mockReturnValue(leanQuery(domainDocument));

    const response = await request(app).delete(`/api/domains/${id}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ id, deleted: true });
  });
});

afterAll(() => {
  mongoose.connection.readyState = originalReadyState;
});
