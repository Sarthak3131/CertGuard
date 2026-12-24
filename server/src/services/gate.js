import { inspectSsl } from './ssl.js';

const DAY_MS = 24 * 60 * 60 * 1000;

function validDate(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

function hasIssuer(value) {
  if (typeof value === 'string') return value.trim().length > 0;
  return Boolean(value && typeof value === 'object' && Object.keys(value).length);
}

function gateResponse({
  result,
  reasonCodes,
  hostname,
  minValidityDays,
  checkedAt,
  validFrom = null,
  expiresAt = null,
  remainingValidityMs = null,
}, statusCode) {
  return {
    statusCode,
    body: {
      result,
      reasonCodes,
      hostname,
      validFrom: validFrom?.toISOString() || null,
      expiresAt: expiresAt?.toISOString() || null,
      remainingValidityMs,
      minValidityDays,
      checkedAt: checkedAt.toISOString(),
    },
  };
}

export function evaluateGateObservation(hostname, minValidityDays, observation, checkedAt = new Date()) {
  const validFrom = validDate(observation?.validFrom);
  const expiresAt = validDate(observation?.validTo);
  const metadataReady = Boolean(
    validFrom
    && expiresAt
    && expiresAt > validFrom
    && hasIssuer(observation.issuer)
    && typeof observation.serial === 'string' && observation.serial.trim()
    && typeof observation.fingerprint256 === 'string' && observation.fingerprint256.trim()
    && Array.isArray(observation.sans),
  );
  const remainingValidityMs = expiresAt ? expiresAt.getTime() - checkedAt.getTime() : null;
  const reasonCodes = [];

  if (!metadataReady) reasonCodes.push('CERTIFICATE_METADATA_UNAVAILABLE');
  if (observation?.hostnameMatches !== true) reasonCodes.push('HOSTNAME_MISMATCH');
  if (observation?.trusted !== true) reasonCodes.push('UNTRUSTED_CERTIFICATE');
  if (validFrom && checkedAt < validFrom) reasonCodes.push('CERTIFICATE_NOT_YET_VALID');
  if (expiresAt && checkedAt >= expiresAt) reasonCodes.push('CERTIFICATE_EXPIRED');
  if (
    remainingValidityMs !== null
    && remainingValidityMs < minValidityDays * DAY_MS
  ) {
    reasonCodes.push('INSUFFICIENT_VALIDITY');
  }

  return gateResponse({
    result: reasonCodes.length ? 'FAIL' : 'PASS',
    reasonCodes,
    hostname,
    minValidityDays,
    checkedAt,
    validFrom,
    expiresAt,
    remainingValidityMs,
  }, reasonCodes.length ? 422 : 200);
}

function mapInspectionFailure(error) {
  const code = error?.code;
  if (code === 'DNS_TIMEOUT' || code === 'TLS_TIMEOUT') return { code, statusCode: 504 };
  if (code === 'HOSTNAME_NOT_PUBLIC') return { code, statusCode: 422 };
  if (code === 'DNS_RESOLUTION_FAILED') return { code, statusCode: 502 };
  if (code === 'TLS_HANDSHAKE_FAILED' || code === 'CERTIFICATE_UNAVAILABLE' || code === 'CERTIFICATE_METADATA_INVALID') {
    return { code, statusCode: 502 };
  }
  console.error('Deployment gate inspection failed unexpectedly.');
  return { code: 'UNEXPECTED_INSPECTION_ERROR', statusCode: 502 };
}

export async function checkDeploymentGate({ hostname, minValidityDays }) {
  let observation;
  try {
    observation = await inspectSsl(hostname);
  } catch (error) {
    const checkedAt = new Date();
    const failure = mapInspectionFailure(error);
    return gateResponse({
      result: 'FAIL',
      reasonCodes: [failure.code],
      hostname,
      minValidityDays,
      checkedAt,
    }, failure.statusCode);
  }

  return evaluateGateObservation(hostname, minValidityDays, observation, new Date());
}
