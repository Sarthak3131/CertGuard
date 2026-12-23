import { describe, expect, test } from 'vitest';
import {
  compareCertificateSnapshots,
  normalizeCertificateSnapshot,
} from '../utils/certificateDrift.js';

const previous = normalizeCertificateSnapshot('www.example.com', {
  issuer: { CN: 'Example CA', O: 'Example Org' },
  serial: 'AA:01',
  fingerprint256: 'AA:BB:01',
  sans: ['DNS:www.example.com', 'www.example.com', 'example.com'],
  validFrom: '2030-01-01T00:00:00.000Z',
  validTo: '2031-01-01T00:00:00.000Z',
  trustStatus: 'trusted',
});

function nextSnapshot(overrides = {}) {
  return normalizeCertificateSnapshot('www.example.com', {
    issuer: { O: 'Example Org', CN: 'Example CA' },
    serial: 'AA:01',
    fingerprint256: 'AA:BB:01',
    sans: ['example.com', 'www.example.com'],
    validFrom: '2030-01-01T00:00:00.000Z',
    validTo: '2031-01-01T00:00:00.000Z',
    trustStatus: 'trusted',
    ...overrides,
  });
}

describe('certificate drift comparison', () => {
  test('ignores SAN ordering and duplicates', () => {
    expect(compareCertificateSnapshots(previous, nextSnapshot())).toMatchObject({
      detected: false,
      severity: 'none',
      category: 'unchanged',
    });
  });

  test('normalizes IP SANs and retains IPv6 alternatives', () => {
    const snapshot = normalizeCertificateSnapshot('www.example.com', {
      issuer: 'Example CA',
      serial: '01',
      fingerprint256: 'AA',
      sans: ['2001:4860:4860::8888', '93.184.216.34'],
      validFrom: '2030-01-01T00:00:00.000Z',
      validTo: '2031-01-01T00:00:00.000Z',
      trustStatus: 'trusted',
    });

    expect(snapshot.sans).toEqual(['2001:4860:4860::8888', '93.184.216.34']);
  });

  test('classifies a same-issuer certificate renewal as informational', () => {
    const drift = compareCertificateSnapshots(previous, nextSnapshot({
      serial: 'AA:02',
      fingerprint256: 'CC:DD:02',
      validTo: '2032-01-01T00:00:00.000Z',
    }));

    expect(drift).toMatchObject({
      detected: true,
      severity: 'informational',
      category: 'normal-renewal',
    });
  });

  test('classifies issuer changes and removed SANs as warnings', () => {
    expect(compareCertificateSnapshots(previous, nextSnapshot({
      issuer: { CN: 'Other CA' },
      fingerprint256: 'CC:DD:02',
    })).category).toBe('issuer-change');

    const removedSan = compareCertificateSnapshots(previous, nextSnapshot({
      sans: ['www.example.com'],
      fingerprint256: 'CC:DD:03',
    }));
    expect(removedSan).toMatchObject({ severity: 'warning', category: 'removed-san' });
  });

  test('classifies untrusted observations as critical', () => {
    expect(compareCertificateSnapshots(previous, nextSnapshot({
      trustStatus: 'untrusted',
    }))).toMatchObject({
      detected: true,
      severity: 'critical',
      category: 'invalid-certificate',
    });
  });
});
