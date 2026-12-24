const REASON_LABELS = {
  GATE_NOT_CONFIGURED: 'The server deployment gate is not configured.',
  GATE_API_KEY_INVALID: 'The API key is missing or incorrect.',
  HOSTNAME_NOT_PUBLIC: 'The hostname does not resolve exclusively to public IP addresses.',
  DNS_RESOLUTION_FAILED: 'Public DNS resolution failed.',
  DNS_TIMEOUT: 'Public DNS resolution timed out.',
  TLS_TIMEOUT: 'The TLS handshake timed out.',
  TLS_HANDSHAKE_FAILED: 'The TLS handshake failed.',
  CERTIFICATE_UNAVAILABLE: 'The server did not provide a certificate.',
  CERTIFICATE_METADATA_INVALID: 'The certificate metadata was invalid.',
  CERTIFICATE_METADATA_UNAVAILABLE: 'Required certificate metadata is unavailable.',
  CERTIFICATE_NOT_YET_VALID: 'The certificate is not valid yet.',
  CERTIFICATE_EXPIRED: 'The certificate has expired.',
  UNTRUSTED_CERTIFICATE: 'The certificate chain is not trusted.',
  HOSTNAME_MISMATCH: 'The certificate does not match the requested hostname.',
  INSUFFICIENT_VALIDITY: 'The certificate does not meet the minimum remaining validity.',
  UNEXPECTED_INSPECTION_ERROR: 'An unexpected inspection error occurred; the gate failed closed.',
  RATE_LIMITED: 'The deployment gate request limit was reached.',
};

export function extractDeploymentGateResult(value) {
  const body = value?.response?.data || value?.data || value;
  if (!body || !['PASS', 'FAIL'].includes(body.result) || !Array.isArray(body.reasonCodes)) {
    return null;
  }
  return body;
}

export function deploymentGateReason(code) {
  return REASON_LABELS[code] || `Gate check failed (${String(code).replaceAll('_', ' ').toLowerCase()}).`;
}

export function formatGateValidity(milliseconds) {
  if (!Number.isFinite(milliseconds)) return 'Unavailable';
  if (milliseconds <= 0) return 'Expired';
  const days = Math.floor(milliseconds / (24 * 60 * 60 * 1000));
  const hours = Math.floor((milliseconds % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  const dayLabel = days === 1 ? 'day' : 'days';
  const hourLabel = hours === 1 ? 'hour' : 'hours';
  return days ? `${days} ${dayLabel}, ${hours} ${hourLabel}` : `${hours} ${hourLabel}`;
}
