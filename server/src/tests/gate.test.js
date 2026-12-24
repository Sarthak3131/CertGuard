import { afterAll, beforeEach, describe, expect, test, vi } from 'vitest';
import request from 'supertest';
import { HttpError } from '../utils/HttpError.js';

const mocks = vi.hoisted(() => ({ inspectSsl: vi.fn() }));
vi.mock('../services/ssl.js', () => ({ inspectSsl: mocks.inspectSsl }));

import { createApp } from '../app.js';
import { evaluateGateObservation } from '../services/gate.js';

const app = createApp();
const apiKey = 'test-deployment-gate-key-with-at-least-32-characters';

function observation(overrides = {}) {
  const validFrom = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const validTo = new Date(Date.now() + 40 * 24 * 60 * 60 * 1000).toISOString();
  return {
    issuer: { CN: 'Example Issuing CA' },
    serial: '01A2',
    fingerprint256: 'AA:BB:CC',
    sans: ['api.example.com'],
    validFrom,
    validTo,
    trusted: true,
    hostnameMatches: true,
    ...overrides,
  };
}

describe('POST /api/gate/check', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('GATE_API_KEY', apiKey);
    mocks.inspectSsl.mockResolvedValue(observation());
  });

  test('fails closed without configured or valid API keys before network inspection', async () => {
    vi.stubEnv('GATE_API_KEY', '');
    const unconfigured = await request(app).post('/api/gate/check').send({ hostname: 'api.example.com' });
    vi.stubEnv('GATE_API_KEY', apiKey);
    const unauthorized = await request(app).post('/api/gate/check')
      .set('X-API-Key', 'incorrect-key')
      .send({ hostname: 'api.example.com' });

    expect(unconfigured.status).toBe(503);
    expect(unconfigured.body.reasonCodes).toContain('GATE_NOT_CONFIGURED');
    expect(unauthorized.status).toBe(401);
    expect(unauthorized.body.reasonCodes).toContain('GATE_API_KEY_INVALID');
    expect(JSON.stringify(unauthorized.body)).not.toContain(apiKey);
    expect(mocks.inspectSsl).not.toHaveBeenCalled();
  });

  test('passes trusted, hostname-verified certificates with sufficient validity', async () => {
    const response = await request(app)
      .post('/api/gate/check')
      .set('X-API-Key', apiKey)
      .send({ hostname: 'API.EXAMPLE.COM.', minValidityDays: 15 });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      result: 'PASS',
      reasonCodes: [],
      hostname: 'api.example.com',
      minValidityDays: 15,
      expiresAt: expect.any(String),
      checkedAt: expect.any(String),
    });
    expect(mocks.inspectSsl).toHaveBeenCalledWith('api.example.com');
  });

  test('defaults the minimum validity to fifteen days', async () => {
    const response = await request(app)
      .post('/api/gate/check')
      .set('X-API-Key', apiKey)
      .send({ hostname: 'api.example.com' });

    expect(response.status).toBe(200);
    expect(response.body.minValidityDays).toBe(15);
  });

  test('rejects invalid gate input before TLS inspection', async () => {
    const response = await request(app)
      .post('/api/gate/check')
      .set('X-API-Key', apiKey)
      .send({ hostname: 'api.example.com', minValidityDays: 366 });

    expect(response.status).toBe(400);
    expect(mocks.inspectSsl).not.toHaveBeenCalled();
  });

  test('uses an exact inclusive validity threshold', () => {
    const checkedAt = new Date('2035-01-01T00:00:00.000Z');
    const threshold = 15 * 24 * 60 * 60 * 1000;
    const certificate = observation({
      validFrom: '2034-01-01T00:00:00.000Z',
      validTo: new Date(checkedAt.getTime() + threshold).toISOString(),
    });

    const exact = evaluateGateObservation('api.example.com', 15, certificate, checkedAt);
    const below = evaluateGateObservation('api.example.com', 15, {
      ...certificate,
      validTo: new Date(checkedAt.getTime() + threshold - 1).toISOString(),
    }, checkedAt);

    expect(exact.body.result).toBe('PASS');
    expect(below.body.reasonCodes).toContain('INSUFFICIENT_VALIDITY');
  });

  test('rejects expired and not-yet-valid certificates using the exact check timestamp', () => {
    const checkedAt = new Date('2035-01-01T00:00:00.000Z');
    const base = observation({
      validFrom: '2034-01-01T00:00:00.000Z',
      validTo: '2036-01-01T00:00:00.000Z',
    });
    const expired = evaluateGateObservation('api.example.com', 1, {
      ...base,
      validTo: checkedAt.toISOString(),
    }, checkedAt);
    const notYetValid = evaluateGateObservation('api.example.com', 1, {
      ...base,
      validFrom: new Date(checkedAt.getTime() + 1).toISOString(),
    }, checkedAt);

    expect(expired.body.reasonCodes).toContain('CERTIFICATE_EXPIRED');
    expect(notYetValid.body.reasonCodes).toContain('CERTIFICATE_NOT_YET_VALID');
  });

  test('fails closed when required certificate metadata is missing', () => {
    const result = evaluateGateObservation('api.example.com', 15, observation({
      issuer: null,
      validFrom: null,
    }), new Date());

    expect(result.body.result).toBe('FAIL');
    expect(result.body.reasonCodes).toContain('CERTIFICATE_METADATA_UNAVAILABLE');
  });

  test('fails for untrusted chains and hostname mismatches', async () => {
    mocks.inspectSsl.mockResolvedValueOnce(observation({ trusted: false }))
      .mockResolvedValueOnce(observation({ trusted: false, hostnameMatches: false }));

    const untrusted = await request(app).post('/api/gate/check')
      .set('X-API-Key', apiKey).send({ hostname: 'api.example.com' });
    const mismatch = await request(app).post('/api/gate/check')
      .set('X-API-Key', apiKey).send({ hostname: 'api.example.com' });

    expect(untrusted.status).toBe(422);
    expect(untrusted.body.reasonCodes).toContain('UNTRUSTED_CERTIFICATE');
    expect(mismatch.status).toBe(422);
    expect(mismatch.body.reasonCodes).toEqual(expect.arrayContaining(['HOSTNAME_MISMATCH', 'UNTRUSTED_CERTIFICATE']));
  });

  test('fails closed on DNS and TLS timeouts with structured reasons', async () => {
    mocks.inspectSsl.mockRejectedValueOnce(new HttpError(504, 'DNS lookup timed out.', 'DNS_TIMEOUT'))
      .mockRejectedValueOnce(new HttpError(504, 'TLS handshake timed out.', 'TLS_TIMEOUT'));

    const dns = await request(app).post('/api/gate/check')
      .set('X-API-Key', apiKey).send({ hostname: 'api.example.com' });
    const tls = await request(app).post('/api/gate/check')
      .set('X-API-Key', apiKey).send({ hostname: 'api.example.com' });

    expect(dns.status).toBe(504);
    expect(dns.body).toMatchObject({ result: 'FAIL', reasonCodes: ['DNS_TIMEOUT'] });
    expect(tls.status).toBe(504);
    expect(tls.body).toMatchObject({ result: 'FAIL', reasonCodes: ['TLS_TIMEOUT'] });
  });

  test('returns a generic fail-closed result for unexpected inspection errors', async () => {
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
    mocks.inspectSsl.mockRejectedValueOnce(new Error('secret-bearing internal details'));

    const response = await request(app).post('/api/gate/check')
      .set('X-API-Key', apiKey).send({ hostname: 'api.example.com' });

    expect(response.status).toBe(502);
    expect(response.body).toMatchObject({
      result: 'FAIL',
      reasonCodes: ['UNEXPECTED_INSPECTION_ERROR'],
    });
    expect(JSON.stringify(response.body)).not.toContain('secret-bearing');
    expect(logError).toHaveBeenCalledWith('Deployment gate inspection failed unexpectedly.');
    logError.mockRestore();
  });
});

afterAll(() => {
  vi.unstubAllEnvs();
});
