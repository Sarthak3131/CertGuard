import { Certificate } from '../models/Certificate.js';
import { Domain } from '../models/Domain.js';
import { classifyExpiry } from '../utils/expiryClassifier.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const SEVERITY_ORDER = { critical: 0, warning: 1, informational: 2 };

function expirySeverity(status) {
  if (status === 'Expired' || status === 'Critical') return 'critical';
  if (status === 'Warning') return 'warning';
  return 'informational';
}

export async function listAlerts() {
  const now = new Date();
  const deadline = new Date(now.getTime() + 30 * DAY_MS);
  const [domains, expiringCertificates, untrustedCertificates, driftingCertificates] = await Promise.all([
    Domain.find({ expiryDate: { $lte: deadline } }).limit(500).lean(),
    Certificate.find({ validTo: { $lte: deadline } }).limit(500).lean(),
    Certificate.find({ trustStatus: { $in: ['untrusted', 'unknown'] } }).limit(500).lean(),
    Certificate.find({ 'drift.detected': true }).limit(500).lean(),
  ]);

  const alerts = [
    ...domains.map((domain) => {
      const status = classifyExpiry(domain.expiryDate, now);
      return {
        id: `domain-expiry:${domain._id}`,
        type: 'domain-expiry',
        severity: expirySeverity(status),
        status,
        domainId: domain._id,
        subject: domain.name,
        expiresAt: domain.expiryDate,
      };
    }),
    ...expiringCertificates.map((certificate) => {
      const status = classifyExpiry(certificate.validTo, now);
      return {
        id: `certificate-expiry:${certificate._id}`,
        type: 'certificate-expiry',
        severity: expirySeverity(status),
        status,
        certificateId: certificate._id,
        domainId: certificate.domainId,
        subject: certificate.hostname,
        expiresAt: certificate.validTo,
      };
    }),
    ...untrustedCertificates.map((certificate) => ({
      id: `trust-failure:${certificate._id}`,
      type: 'trust-failure',
      severity: 'critical',
      status: certificate.trustStatus,
      certificateId: certificate._id,
      domainId: certificate.domainId,
      subject: certificate.hostname,
      observedAt: certificate.scannedAt,
    })),
    ...driftingCertificates.map((certificate) => ({
      id: `certificate-drift:${certificate._id}`,
      type: 'certificate-drift',
      severity: certificate.drift?.severity || 'warning',
      status: certificate.drift?.category || 'certificate-change',
      certificateId: certificate._id,
      domainId: certificate.domainId,
      subject: certificate.hostname,
      changedFields: certificate.drift?.changedFields || [],
      observedAt: certificate.drift?.observedAt || certificate.scannedAt,
    })),
  ].filter((alert) => alert.status !== 'Healthy');

  alerts.sort((left, right) => (
    SEVERITY_ORDER[left.severity] - SEVERITY_ORDER[right.severity]
    || new Date(left.expiresAt || left.observedAt || 0) - new Date(right.expiresAt || right.observedAt || 0)
  ));
  return { data: alerts, generatedAt: now };
}
