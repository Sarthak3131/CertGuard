const DAY_MS = 24 * 60 * 60 * 1000;

export const EXPIRY_STATUSES = [
  'Expired',
  'Critical',
  'Warning',
  'Expiring Soon',
  'Healthy',
];

function timestamp(value) {
  if (
    value === null
    || value === undefined
    || (typeof value !== 'string' && typeof value !== 'number' && !(value instanceof Date))
    || (typeof value === 'string' && value.trim() === '')
  ) {
    return Number.NaN;
  }

  return new Date(value).getTime();
}

export function classifyExpiry(expiryDate, now = new Date()) {
  const expiryTime = timestamp(expiryDate);
  const nowTime = timestamp(now);

  if (!Number.isFinite(expiryTime) || !Number.isFinite(nowTime)) {
    throw new TypeError('Expiry date and current time must be valid dates.');
  }

  const remainingMs = expiryTime - nowTime;

  if (remainingMs <= 0) return 'Expired';
  if (remainingMs <= 7 * DAY_MS) return 'Critical';
  if (remainingMs <= 15 * DAY_MS) return 'Warning';
  if (remainingMs <= 30 * DAY_MS) return 'Expiring Soon';
  return 'Healthy';
}
