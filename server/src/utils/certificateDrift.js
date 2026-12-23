import { isIP } from 'node:net';
import { normalizeHostname } from './domainName.js';

const DRIFT_FIELDS = ['fingerprint', 'issuer', 'serial', 'sans', 'validTo'];

function normalizedSans(sans = []) {
  return [...new Set(sans.map((san) => (
    isIP(san.trim()) ? san.trim().toLowerCase() : normalizeHostname(san)
  )).filter(Boolean))].sort();
}

export function normalizeCertificateSnapshot(hostname, observation) {
  const issuer = typeof observation.issuer === 'string'
    ? observation.issuer.trim()
    : Object.entries(observation.issuer || {})
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, value]) => `${key}=${value}`)
      .join(', ');

  return {
    hostname: normalizeHostname(hostname),
    issuer,
    fingerprint: String(observation.fingerprint256 || observation.fingerprint || '')
      .replaceAll(':', '')
      .toLowerCase(),
    serial: String(observation.serial || '').replaceAll(':', '').toLowerCase(),
    sans: normalizedSans(observation.sans || []),
    validFrom: new Date(observation.validFrom),
    validTo: new Date(observation.validTo),
    trustStatus: observation.trustStatus,
  };
}

export function compareCertificateSnapshots(previous, current) {
  const changedFields = DRIFT_FIELDS.filter((field) => {
    if (field === 'sans') {
      return JSON.stringify(normalizedSans(previous.sans))
        !== JSON.stringify(normalizedSans(current.sans));
    }

    if (field === 'validTo') {
      return new Date(previous.validTo).getTime() !== new Date(current.validTo).getTime();
    }

    return String(previous[field] || '').toLowerCase()
      !== String(current[field] || '').toLowerCase();
  });

  if (current.trustStatus !== 'trusted') {
    return {
      detected: true,
      severity: 'critical',
      category: 'invalid-certificate',
      changedFields: current.trustStatus !== previous.trustStatus
        ? [...changedFields, 'trustStatus']
        : changedFields,
    };
  }

  if (changedFields.length === 0) {
    return {
      detected: false,
      severity: 'none',
      category: 'unchanged',
      changedFields: [],
    };
  }

  const removedSan = normalizedSans(previous.sans)
    .some((san) => !normalizedSans(current.sans).includes(san));
  if (previous.issuer !== current.issuer) {
    return { detected: true, severity: 'warning', category: 'issuer-change', changedFields };
  }
  if (removedSan) {
    return { detected: true, severity: 'warning', category: 'removed-san', changedFields };
  }

  const isRenewal = previous.fingerprint !== current.fingerprint
    && current.validTo > previous.validTo
    && JSON.stringify(normalizedSans(previous.sans)) === JSON.stringify(normalizedSans(current.sans));
  if (isRenewal) {
    return { detected: true, severity: 'informational', category: 'normal-renewal', changedFields };
  }

  return { detected: true, severity: 'warning', category: 'certificate-change', changedFields };
}
