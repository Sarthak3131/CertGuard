import { getRemainingDays } from './expiryRunway.js';

export function formatDate(value, options = {}) {
  if (!value) return '—';
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...options,
  }).format(date);
}

export function formatDateTime(value) {
  return formatDate(value, { hour: '2-digit', minute: '2-digit' });
}

export function remainingText(value, now = new Date()) {
  const days = getRemainingDays(value, now);
  if (days === null) return 'Unknown';
  const difference = new Date(value).getTime() - new Date(now).getTime();
  if (difference === 0) return 'Expired now';
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return 'Expires today';
  return `${days}d remaining`;
}

export function displayIssuer(issuer) {
  if (typeof issuer === 'string') return issuer || 'Unknown issuer';
  if (!issuer || typeof issuer !== 'object') return 'Unknown issuer';
  return [issuer.CN, issuer.O, issuer.OU, issuer.C]
    .filter((value) => typeof value === 'string' && value.trim())
    .join(' · ') || Object.values(issuer).filter(Boolean).join(' · ') || 'Unknown issuer';
}

export function driftLabel(drift) {
  const labels = {
    baseline: 'Baseline',
    unchanged: 'Unchanged',
    'normal-renewal': 'Normal renewal',
    'issuer-change': 'Issuer changed',
    'removed-san': 'SAN removed',
    'certificate-change': 'Certificate changed',
    'invalid-certificate': 'Trust failure',
  };
  return labels[drift?.category] || 'No recent drift';
}

export function driftTone(drift) {
  if (!drift?.detected) return 'sage';
  if (drift.severity === 'critical') return 'critical';
  if (drift.severity === 'warning') return 'warning';
  return 'info';
}
