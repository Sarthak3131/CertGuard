import { beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  domainFind: vi.fn(),
  certificateFind: vi.fn(),
}));

vi.mock('../models/Domain.js', () => ({ Domain: { find: mocks.domainFind } }));
vi.mock('../models/Certificate.js', () => ({ Certificate: { find: mocks.certificateFind } }));

import { listAlerts } from '../services/alerts.js';

function limited(value) {
  return {
    limit: vi.fn().mockReturnValue({
      lean: vi.fn().mockResolvedValue(value),
    }),
  };
}

describe('dynamic alerts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.domainFind.mockReturnValue(limited([{
      _id: 'domain-1',
      name: 'expired.example.com',
      expiryDate: new Date(Date.now() - 1000),
    }]));
    mocks.certificateFind.mockImplementation((query) => {
      if (query.trustStatus) {
        return limited([{
          _id: 'cert-untrusted',
          domainId: 'domain-1',
          hostname: 'bad.example.com',
          trustStatus: 'untrusted',
          scannedAt: new Date(),
        }]);
      }
      if (query['drift.detected']) {
        return limited([{
          _id: 'cert-drift',
          domainId: 'domain-1',
          hostname: 'changed.example.com',
          drift: {
            detected: true,
            severity: 'warning',
            category: 'removed-san',
            changedFields: ['sans'],
            observedAt: new Date(),
          },
        }]);
      }
      return limited([{
        _id: 'cert-expiring',
        domainId: 'domain-1',
        hostname: 'soon.example.com',
        validTo: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      }]);
    });
  });

  test('builds current expiry, trust, and drift alerts ordered by severity', async () => {
    const result = await listAlerts();

    expect(result.data.map(({ type }) => type)).toEqual([
      'domain-expiry',
      'trust-failure',
      'certificate-expiry',
      'certificate-drift',
    ]);
    expect(result.data[0]).toMatchObject({ severity: 'critical', status: 'Expired' });
    expect(result.data[1]).toMatchObject({ severity: 'critical', status: 'untrusted' });
    expect(result.data[3]).toMatchObject({
      severity: 'warning',
      status: 'removed-san',
      changedFields: ['sans'],
    });
    expect(mocks.certificateFind).toHaveBeenCalledWith({
      trustStatus: { $in: ['untrusted', 'unknown'] },
    });
  });
});
