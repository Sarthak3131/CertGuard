import { Domain } from '../models/Domain.js';
import { Certificate } from '../models/Certificate.js';
import { RenewalHistory } from '../models/RenewalHistory.js';
import { classifyExpiry } from '../utils/expiryClassifier.js';
import { HttpError } from '../utils/HttpError.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function expiryStatusRange(status, now) {
  const start = now.getTime();
  const after = (days) => new Date(start + days * DAY_MS);

  switch (status) {
    case 'Expired':
      return { $lte: now };
    case 'Critical':
      return { $gt: now, $lte: after(7) };
    case 'Warning':
      return { $gt: after(7), $lte: after(15) };
    case 'Expiring Soon':
      return { $gt: after(15), $lte: after(30) };
    case 'Healthy':
      return { $gt: after(30) };
    default:
      return undefined;
  }
}

export function serializeDomain(domain, now = new Date()) {
  const value = typeof domain.toObject === 'function' ? domain.toObject() : domain;
  return {
    ...value,
    expiryStatus: classifyExpiry(value.expiryDate, now),
  };
}

export function validateDomainId(id) {
  if (!OBJECT_ID_PATTERN.test(id)) {
    throw new HttpError(400, 'A valid domain ID is required.');
  }
}

export async function listDomains(filters) {
  const now = new Date();
  const query = {};

  if (filters.environment) query.environment = filters.environment;
  if (filters.autoRenewal !== undefined) query.autoRenewal = filters.autoRenewal;
  if (filters.q) {
    const search = new RegExp(escapeRegex(filters.q), 'i');
    query.$or = [{ name: search }, { registrar: search }];
  }

  const expiryDate = {};
  if (filters.expiryAfter) expiryDate.$gte = filters.expiryAfter;
  if (filters.expiryBefore) expiryDate.$lte = filters.expiryBefore;
  if (filters.expiryStatus) {
    Object.assign(expiryDate, expiryStatusRange(filters.expiryStatus, now));
  }
  if (Object.keys(expiryDate).length > 0) query.expiryDate = expiryDate;

  const offset = (filters.page - 1) * filters.limit;
  const sort = { [filters.sort]: filters.order === 'desc' ? -1 : 1 };
  const [domains, total] = await Promise.all([
    Domain.find(query).sort(sort).skip(offset).limit(filters.limit).lean(),
    Domain.countDocuments(query),
  ]);

  return {
    data: domains.map((domain) => serializeDomain(domain, now)),
    pagination: { page: filters.page, limit: filters.limit, total },
  };
}

export async function createDomain(fields) {
  return serializeDomain(await Domain.create(fields));
}

export async function getDomain(id) {
  validateDomainId(id);
  const domain = await Domain.findById(id).lean();
  if (!domain) {
    throw new HttpError(404, 'Domain not found.');
  }
  return serializeDomain(domain);
}

export async function updateDomain(id, fields) {
  validateDomainId(id);
  const domain = await Domain.findByIdAndUpdate(id, fields, {
    new: true,
    runValidators: true,
  }).lean();
  if (!domain) {
    throw new HttpError(404, 'Domain not found.');
  }
  return serializeDomain(domain);
}

export async function deleteDomain(id) {
  validateDomainId(id);

  const [hasCertificates, hasRenewalHistory] = await Promise.all([
    Certificate.exists({ domainId: id }),
    RenewalHistory.exists({ domainId: id }),
  ]);
  if (hasCertificates || hasRenewalHistory) {
    throw new HttpError(409, 'Domain has associated certificate or renewal history records.');
  }

  const domain = await Domain.findByIdAndDelete(id).lean();
  if (!domain) {
    throw new HttpError(404, 'Domain not found.');
  }
}
