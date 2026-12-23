import { describe, expect, test } from 'vitest';
import mongoose from 'mongoose';
import { Domain } from '../models/Domain.js';
import { Certificate } from '../models/Certificate.js';
import { ScanHistory } from '../models/ScanHistory.js';
import { RenewalHistory } from '../models/RenewalHistory.js';

const objectId = new mongoose.Types.ObjectId();

describe('Mongoose model validation', () => {
  test('normalizes and validates domain names', async () => {
    const domain = new Domain({
      name: ' Exämple.COM. ',
      expiryDate: '2035-01-01T00:00:00.000Z',
      environment: 'production',
    });

    await expect(domain.validate()).resolves.toBeUndefined();
    expect(domain.name).toBe('xn--exmple-cua.com');
  });

  test('rejects malformed domain names', async () => {
    const domain = new Domain({
      name: 'not a domain',
      expiryDate: '2035-01-01T00:00:00.000Z',
      environment: 'production',
    });

    await expect(domain.validate()).rejects.toMatchObject({ name: 'ValidationError' });
  });

  test('requires certificate validity dates to be ordered', async () => {
    const certificate = new Certificate({
      domainId: objectId,
      hostname: 'www.example.com',
      issuer: 'Example CA',
      fingerprint: 'fingerprint',
      serial: 'serial',
      validFrom: '2035-01-02T00:00:00.000Z',
      validTo: '2035-01-01T00:00:00.000Z',
      trustStatus: 'trusted',
    });

    await expect(certificate.validate()).rejects.toMatchObject({ name: 'ValidationError' });
  });

  test('requires a certificate snapshot in scan history', async () => {
    const scan = new ScanHistory({ certificateId: objectId });
    await expect(scan.validate()).rejects.toMatchObject({ name: 'ValidationError' });
  });

  test('requires exactly one renewal history reference', async () => {
    const renewal = new RenewalHistory({
      domainId: objectId,
      certificateId: objectId,
      previousExpiryDate: '2035-01-01T00:00:00.000Z',
      newExpiryDate: '2036-01-01T00:00:00.000Z',
    });

    await expect(renewal.validate()).rejects.toMatchObject({ name: 'ValidationError' });
  });
});
