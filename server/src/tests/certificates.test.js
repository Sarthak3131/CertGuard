import { afterAll, beforeEach, describe, expect, test, vi } from 'vitest';
import mongoose from 'mongoose';
import request from 'supertest';

const mocks = vi.hoisted(() => ({
  inspectSsl: vi.fn(),
  domainFindById: vi.fn(),
  certificateExists: vi.fn(),
  certificateCreate: vi.fn(),
  certificateFindById: vi.fn(),
  certificateFind: vi.fn(),
  certificateCountDocuments: vi.fn(),
  certificateFindByIdAndDelete: vi.fn(),
  scanCreate: vi.fn(),
  scanFind: vi.fn(),
  scanFindOne: vi.fn(),
  scanExists: vi.fn(),
  scanDeleteOne: vi.fn(),
  renewalExists: vi.fn(),
  renewalCreate: vi.fn(),
}));

vi.mock('../services/ssl.js', () => ({ inspectSsl: mocks.inspectSsl }));
vi.mock('../models/Domain.js', () => ({
  Domain: { findById: mocks.domainFindById },
}));
vi.mock('../models/Certificate.js', () => ({
  Certificate: {
    exists: mocks.certificateExists,
    create: mocks.certificateCreate,
    findById: mocks.certificateFindById,
    find: mocks.certificateFind,
    countDocuments: mocks.certificateCountDocuments,
    findByIdAndDelete: mocks.certificateFindByIdAndDelete,
  },
}));
vi.mock('../models/ScanHistory.js', () => ({
  ScanHistory: {
    create: mocks.scanCreate,
    find: mocks.scanFind,
    findOne: mocks.scanFindOne,
    exists: mocks.scanExists,
    deleteOne: mocks.scanDeleteOne,
  },
}));
vi.mock('../models/RenewalHistory.js', () => ({
  RenewalHistory: { exists: mocks.renewalExists, create: mocks.renewalCreate },
}));

import { createApp } from '../app.js';
import { createCertificateSchema } from '../schemas/certificates.js';
import {
  createCertificate,
  deleteCertificate,
  scanCertificate,
} from '../services/certificates.js';
import { HttpError } from '../utils/HttpError.js';

const app = createApp();
const domainId = '507f1f77bcf86cd799439011';
const certificateId = new mongoose.Types.ObjectId();
const domain = { _id: domainId, name: 'example.com' };
const observation = {
  issuer: { O: 'Example Org', CN: 'Example CA' },
  serial: '01',
  fingerprint256: 'AA:BB',
  sans: ['www.example.com', 'example.com'],
  validFrom: '2030-01-01T00:00:00.000Z',
  validTo: '2035-01-01T00:00:00.000Z',
  trustStatus: 'trusted',
};
const priorSnapshot = {
  hostname: 'www.example.com',
  issuer: 'CN=Example CA, O=Example Org',
  fingerprint: 'aabb',
  serial: '01',
  sans: ['example.com', 'www.example.com'],
  validFrom: new Date('2030-01-01T00:00:00.000Z'),
  validTo: new Date('2035-01-01T00:00:00.000Z'),
  trustStatus: 'trusted',
};
const session = {
  withTransaction: vi.fn(),
  endSession: vi.fn(),
};

function makeCertificate(overrides = {}) {
  return {
    _id: certificateId,
    domainId,
    hostname: 'www.example.com',
    issuer: 'CN=Example CA, O=Example Org',
    serial: '01',
    fingerprint: 'aabb',
    sans: ['example.com', 'www.example.com'],
    validFrom: new Date('2030-01-01T00:00:00.000Z'),
    validTo: new Date('2035-01-01T00:00:00.000Z'),
    trustStatus: 'trusted',
    scannedAt: new Date('2034-01-01T00:00:00.000Z'),
    drift: { detected: false, severity: 'none', category: 'baseline', changedFields: [] },
    save: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function lean(value) {
  return { lean: vi.fn().mockResolvedValue(value) };
}

function scanHistoryQuery(snapshot) {
  return {
    sort: vi.fn().mockReturnThis(),
    session: vi.fn().mockReturnThis(),
    lean: vi.fn().mockResolvedValue(snapshot ? { normalizedSnapshot: snapshot } : null),
  };
}

describe('certificate management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mongoose.connection.readyState = 1;
    session.withTransaction.mockReset().mockImplementation(async (operation) => operation());
    session.endSession.mockReset().mockResolvedValue(undefined);
    vi.spyOn(mongoose, 'startSession').mockResolvedValue(session);
    mocks.domainFindById.mockReturnValue(lean(domain));
    mocks.certificateExists.mockResolvedValue(null);
    mocks.inspectSsl.mockResolvedValue(observation);
    mocks.certificateCreate.mockImplementation(async (values) => ({
      _id: certificateId,
      ...values,
    }));
    mocks.scanCreate.mockResolvedValue(undefined);
    mocks.scanFindOne.mockReturnValue(scanHistoryQuery(null));
    mocks.scanDeleteOne.mockResolvedValue({ deletedCount: 1 });
    mocks.renewalExists.mockResolvedValue(null);
    mocks.renewalCreate.mockResolvedValue(undefined);
  });

  test('validates certificate creation inputs and rejects invalid domains/hostnames', async () => {
    expect(createCertificateSchema.safeParse({
      domainId: 'invalid',
      hostname: 'www.example.com',
    }).success).toBe(false);
    expect(createCertificateSchema.safeParse({
      domainId,
      hostname: 'not a hostname',
    }).success).toBe(false);

    await expect(createCertificate({ domainId, hostname: 'attacker.test' }))
      .rejects.toMatchObject({ statusCode: 400 });
    expect(mocks.inspectSsl).not.toHaveBeenCalled();
  });

  test('scans and saves verified certificate data and initial history', async () => {
    const result = await createCertificate({ domainId, hostname: 'WWW.EXAMPLE.COM.' });

    expect(result).toMatchObject({
      hostname: 'www.example.com',
      trustStatus: 'trusted',
      sans: ['example.com', 'www.example.com'],
      expiryStatus: expect.any(String),
    });
    expect(mocks.inspectSsl).toHaveBeenCalledWith('www.example.com');
    expect(mocks.certificateCreate).toHaveBeenCalledWith(expect.objectContaining({
      hostname: 'www.example.com',
      fingerprint: 'aabb',
    }));
    expect(mocks.scanCreate).toHaveBeenCalledWith(expect.objectContaining({
      certificateId,
      normalizedSnapshot: expect.objectContaining({ fingerprint: 'aabb' }),
    }));
  });

  test('rejects duplicate tracked hostnames without rescanning', async () => {
    mocks.certificateExists.mockResolvedValue({ _id: certificateId });

    await expect(createCertificate({ domainId, hostname: 'www.example.com' }))
      .rejects.toMatchObject({ statusCode: 409 });
    expect(mocks.inspectSsl).not.toHaveBeenCalled();
  });

  test('failed rescans preserve the last successful observation and release the lock', async () => {
    const certificate = makeCertificate();
    mocks.certificateFindById.mockResolvedValue(certificate);
    mocks.inspectSsl.mockRejectedValueOnce(new HttpError(502, 'TLS inspection failed.'));

    await expect(scanCertificate(String(certificateId)))
      .rejects.toMatchObject({ statusCode: 502 });
    expect(certificate.fingerprint).toBe('aabb');
    expect(certificate.save).not.toHaveBeenCalled();
    expect(mocks.scanCreate).not.toHaveBeenCalled();

    await scanCertificate(String(certificateId));
    expect(mocks.inspectSsl).toHaveBeenCalledTimes(2);
    expect(mocks.scanCreate).toHaveBeenCalledOnce();
    expect(certificate.fingerprint).toBe('aabb');
  });

  test('serializes rescans for a certificate and compares each scan to the prior committed observation', async () => {
    const certificate = makeCertificate();
    let latestSnapshot = null;
    let releaseFirstInspection;
    const firstInspection = new Promise((resolve) => { releaseFirstInspection = resolve; });
    mocks.certificateFindById.mockResolvedValue(certificate);
    mocks.scanFindOne.mockImplementation(() => scanHistoryQuery(latestSnapshot));
    mocks.scanCreate.mockImplementation(async ([record]) => {
      latestSnapshot = record.normalizedSnapshot;
    });
    mocks.inspectSsl
      .mockImplementationOnce(() => firstInspection)
      .mockResolvedValueOnce({
        ...observation,
        fingerprint256: 'CC:DD',
        validTo: '2036-01-01T00:00:00.000Z',
      });

    const first = scanCertificate(String(certificateId));
    await vi.waitFor(() => expect(mocks.inspectSsl).toHaveBeenCalledTimes(1));
    const second = scanCertificate(String(certificateId));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(mocks.inspectSsl).toHaveBeenCalledTimes(1);

    releaseFirstInspection(observation);
    await Promise.all([first, second]);

    expect(mocks.inspectSsl).toHaveBeenCalledTimes(2);
    expect(mocks.scanCreate).toHaveBeenCalledTimes(2);
    expect(mocks.scanCreate.mock.calls[1][0][0].drift).toMatchObject({
      category: 'normal-renewal',
    });
    expect(mocks.renewalCreate).toHaveBeenCalledOnce();
  });

  test('transactional persistence failures leave the prior certificate metadata intact', async () => {
    const certificate = makeCertificate();
    mocks.certificateFindById.mockResolvedValue(certificate);
    mocks.scanFindOne.mockReturnValue(scanHistoryQuery(priorSnapshot));
    mocks.inspectSsl.mockResolvedValue({
      ...observation,
      fingerprint256: 'CC:DD',
      validTo: '2036-01-01T00:00:00.000Z',
    });
    mocks.renewalCreate.mockRejectedValueOnce(new Error('Renewal history write failed.'));

    await expect(scanCertificate(String(certificateId)))
      .rejects.toThrow('Renewal history write failed.');

    expect(certificate.fingerprint).toBe('aabb');
    expect(certificate.validTo).toEqual(priorSnapshot.validTo);
    expect(mocks.scanCreate).toHaveBeenCalledWith(
      [expect.objectContaining({ certificateId })],
      { session },
    );
    expect(certificate.save).toHaveBeenCalledWith({ session });
    expect(mocks.scanDeleteOne).not.toHaveBeenCalled();
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  test('standalone persistence failures compensate scan history and certificate state', async () => {
    const certificate = makeCertificate();
    session.withTransaction.mockRejectedValueOnce(Object.assign(
      new Error('Transaction numbers are only allowed on a replica set member or mongos'),
      { code: 20 },
    ));
    mocks.certificateFindById.mockResolvedValue(certificate);
    mocks.scanFindOne.mockReturnValue(scanHistoryQuery(priorSnapshot));
    mocks.scanCreate.mockResolvedValue({ _id: 'scan-record' });
    mocks.inspectSsl.mockResolvedValue({
      ...observation,
      fingerprint256: 'CC:DD',
      validTo: '2036-01-01T00:00:00.000Z',
    });
    mocks.renewalCreate.mockRejectedValueOnce(new Error('Renewal history write failed.'));

    await expect(scanCertificate(String(certificateId)))
      .rejects.toThrow('Renewal history write failed.');

    expect(certificate.fingerprint).toBe('aabb');
    expect(certificate.save).toHaveBeenCalledTimes(2);
    expect(mocks.scanDeleteOne).toHaveBeenCalledWith({ _id: 'scan-record' });
    expect(session.endSession).toHaveBeenCalledOnce();
  });

  test('rescan compares against the last successful scan and stores drift', async () => {
    const certificate = makeCertificate();
    mocks.certificateFindById.mockResolvedValue(certificate);
    mocks.scanFindOne.mockReturnValue(scanHistoryQuery(priorSnapshot));
    mocks.inspectSsl.mockResolvedValue({
      ...observation,
      fingerprint256: 'CC:DD',
      serial: '02',
      validTo: '2036-01-01T00:00:00.000Z',
    });

    const result = await scanCertificate(String(certificateId));

    expect(result.drift).toMatchObject({
      detected: true,
      severity: 'informational',
      category: 'normal-renewal',
    });
    expect(mocks.scanCreate).toHaveBeenCalledWith(
      [expect.objectContaining({ drift: expect.objectContaining({ category: 'normal-renewal' }) })],
      { session },
    );
    expect(mocks.renewalCreate).toHaveBeenCalledWith(
      [expect.objectContaining({
        certificateId,
        previousExpiryDate: new Date('2035-01-01T00:00:00.000Z'),
        newExpiryDate: new Date('2036-01-01T00:00:00.000Z'),
        source: 'certificate-observation',
      })],
      { session },
    );
    expect(certificate.fingerprint).toBe('ccdd');
    expect(certificate.save).toHaveBeenCalledOnce();
  });

  test('does not record a renewal for a fingerprint change without an expiry extension', async () => {
    const certificate = makeCertificate();
    mocks.certificateFindById.mockResolvedValue(certificate);
    mocks.scanFindOne.mockReturnValue({
      sort: vi.fn().mockReturnValue(lean({
        normalizedSnapshot: {
          hostname: 'www.example.com',
          issuer: 'CN=Example CA, O=Example Org',
          fingerprint: 'aabb',
          serial: '01',
          sans: ['example.com', 'www.example.com'],
          validFrom: new Date('2030-01-01T00:00:00.000Z'),
          validTo: new Date('2035-01-01T00:00:00.000Z'),
          trustStatus: 'trusted',
        },
      })),
    });
    mocks.inspectSsl.mockResolvedValue({ ...observation, fingerprint256: 'CC:DD' });

    await scanCertificate(String(certificateId));

    expect(mocks.renewalExists).not.toHaveBeenCalled();
    expect(mocks.renewalCreate).not.toHaveBeenCalled();
  });

  test('does not record an untrusted observation as a certificate renewal', async () => {
    const certificate = makeCertificate();
    mocks.certificateFindById.mockResolvedValue(certificate);
    mocks.scanFindOne.mockReturnValue({
      sort: vi.fn().mockReturnValue(lean({
        normalizedSnapshot: {
          hostname: 'www.example.com',
          issuer: 'CN=Example CA, O=Example Org',
          fingerprint: 'aabb',
          serial: '01',
          sans: ['example.com', 'www.example.com'],
          validFrom: new Date('2030-01-01T00:00:00.000Z'),
          validTo: new Date('2035-01-01T00:00:00.000Z'),
          trustStatus: 'trusted',
        },
      })),
    });
    mocks.inspectSsl.mockResolvedValue({
      ...observation,
      fingerprint256: 'CC:DD',
      validTo: '2036-01-01T00:00:00.000Z',
      trustStatus: 'untrusted',
    });

    await scanCertificate(String(certificateId));

    expect(mocks.renewalExists).not.toHaveBeenCalled();
    expect(mocks.renewalCreate).not.toHaveBeenCalled();
  });

  test('prevents duplicate renewal entries when the fingerprint and validity extension already exist', async () => {
    const certificate = makeCertificate();
    mocks.certificateFindById.mockResolvedValue(certificate);
    mocks.scanFindOne.mockReturnValue({
      sort: vi.fn().mockReturnValue(lean({
        normalizedSnapshot: {
          hostname: 'www.example.com',
          issuer: 'CN=Example CA, O=Example Org',
          fingerprint: 'aabb',
          serial: '01',
          sans: ['example.com', 'www.example.com'],
          validFrom: new Date('2030-01-01T00:00:00.000Z'),
          validTo: new Date('2035-01-01T00:00:00.000Z'),
          trustStatus: 'trusted',
        },
      })),
    });
    mocks.inspectSsl.mockResolvedValue({
      ...observation,
      fingerprint256: 'CC:DD',
      validTo: '2036-01-01T00:00:00.000Z',
    });
    mocks.renewalExists.mockResolvedValue({ _id: certificateId });

    await scanCertificate(String(certificateId));

    expect(mocks.renewalCreate).not.toHaveBeenCalled();
  });

  test('a successful trusted rescan clears a prior invalid-certificate drift alert', async () => {
    const certificate = makeCertificate({
      trustStatus: 'untrusted',
      drift: {
        detected: true,
        severity: 'critical',
        category: 'invalid-certificate',
        changedFields: ['trustStatus'],
      },
    });
    mocks.certificateFindById.mockResolvedValue(certificate);
    mocks.scanFindOne.mockReturnValue({
      sort: vi.fn().mockReturnValue(lean({
        normalizedSnapshot: {
          hostname: 'www.example.com',
          issuer: 'CN=Example CA, O=Example Org',
          fingerprint: 'aabb',
          serial: '01',
          sans: ['example.com', 'www.example.com'],
          validFrom: new Date('2030-01-01T00:00:00.000Z'),
          validTo: new Date('2035-01-01T00:00:00.000Z'),
          trustStatus: 'trusted',
        },
      })),
    });

    const result = await scanCertificate(String(certificateId));
    expect(result.data.drift).toMatchObject({ detected: false, category: 'unchanged' });
  });

  test('returns 409 rather than orphaning retained scan history during deletion', async () => {
    mocks.scanExists.mockResolvedValue({ _id: certificateId });
    mocks.renewalExists.mockResolvedValue(null);

    await expect(deleteCertificate(String(certificateId)))
      .rejects.toMatchObject({ statusCode: 409 });
    expect(mocks.certificateFindByIdAndDelete).not.toHaveBeenCalled();
  });

  test('rejects invalid IDs at the HTTP boundary', async () => {
    const response = await request(app).get('/api/certificates/not-an-id');
    expect(response.status).toBe(400);
    expect(response.body.error).toBe('Validation failed.');
  });
});

afterAll(() => {
  mongoose.connection.readyState = 0;
  vi.restoreAllMocks();
});
