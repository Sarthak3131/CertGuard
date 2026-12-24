const DAY_MS = 24 * 60 * 60 * 1000;

export function getRemainingDays(expiryDate, now = new Date()) {
  const expiry = new Date(expiryDate).getTime();
  const current = new Date(now).getTime();
  if (!Number.isFinite(expiry) || !Number.isFinite(current)) return null;
  const difference = expiry - current;
  if (difference < 0) return -Math.max(1, Math.ceil(Math.abs(difference) / DAY_MS));
  return Math.ceil(difference / DAY_MS);
}

export function getRunwayPosition(expiryDate, now, days) {
  const current = new Date(now).getTime();
  const expiry = new Date(expiryDate).getTime();
  if (!Number.isFinite(current) || !Number.isFinite(expiry) || ![30, 60, 90].includes(days)) {
    return null;
  }
  return ((expiry - current) / (days * DAY_MS)) * 100;
}

export function combineExpirations(domains, certificates) {
  return [
    ...domains.map((domain) => ({
      id: `domain-${domain._id}`,
      type: 'domain',
      name: domain.name,
      expiresAt: domain.expiryDate,
      status: domain.expiryStatus,
      resourceId: domain._id,
    })),
    ...certificates.map((certificate) => ({
      id: `certificate-${certificate._id}`,
      type: 'certificate',
      name: certificate.hostname,
      expiresAt: certificate.validTo,
      status: certificate.expiryStatus,
      resourceId: certificate._id,
    })),
  ].sort((left, right) => new Date(left.expiresAt) - new Date(right.expiresAt));
}

export function splitRunway(resources, now, days) {
  const end = new Date(now).getTime() + days * DAY_MS;
  const overdue = [];
  const inRange = [];
  const later = [];

  for (const resource of resources) {
    const expiry = new Date(resource.expiresAt).getTime();
    if (!Number.isFinite(expiry)) continue;
    if (expiry <= new Date(now).getTime()) overdue.push(resource);
    else if (expiry <= end) inRange.push(resource);
    else later.push(resource);
  }

  return { overdue, inRange, later };
}
