import mongoose from 'mongoose';
import { Domain } from '../models/Domain.js';
import { RenewalHistory } from '../models/RenewalHistory.js';
import { Certificate } from '../models/Certificate.js';
import { HttpError } from '../utils/HttpError.js';
import { serializeDomain, validateDomainId } from './domains.js';

function isUnsupportedTransaction(error) {
  const message = String(error?.message || '').toLowerCase();
  return (error?.code === 20 || error?.codeName === 'IllegalOperation')
    && message.includes('transaction');
}

function validateRenewalDate(previousExpiryDate, newExpiryDate, now = new Date()) {
  if (!(newExpiryDate instanceof Date) || !Number.isFinite(newExpiryDate.getTime()) || newExpiryDate <= now) {
    throw new HttpError(400, 'The new expiry date must be in the future.');
  }
  if (newExpiryDate <= new Date(previousExpiryDate)) {
    throw new HttpError(400, 'The new expiry date must be later than the current expiry date.');
  }
}

async function loadDomain(id, session) {
  let query = Domain.findById(id);
  if (session) query = query.session(session);
  return query.lean();
}

async function commitDomainRenewal(id, fields, session) {
  const domain = await loadDomain(id, session);
  if (!domain) throw new HttpError(404, 'Domain not found.');
  validateRenewalDate(new Date(domain.expiryDate), fields.newExpiryDate);

  const previousExpiryDate = new Date(domain.expiryDate);
  const options = { new: true, runValidators: true };
  if (session) options.session = session;
  const updated = await Domain.findOneAndUpdate(
    { _id: id, expiryDate: previousExpiryDate },
    { $set: { expiryDate: fields.newExpiryDate } },
    options,
  );
  if (!updated) {
    throw new HttpError(409, 'The domain expiry changed during renewal. Reload and try again.');
  }

  const renewalFields = {
    domainId: updated._id,
    previousExpiryDate,
    newExpiryDate: fields.newExpiryDate,
    source: 'manual-confirmation',
    notes: fields.notes,
    timestamp: new Date(),
  };
  const records = await RenewalHistory.create([renewalFields], session ? { session } : {});
  const renewal = records[0];
  return {
    domain: serializeDomain(updated),
    renewal: typeof renewal.toObject === 'function' ? renewal.toObject() : renewal,
  };
}

async function commitWithoutTransaction(id, fields) {
  const domain = await loadDomain(id);
  if (!domain) throw new HttpError(404, 'Domain not found.');
  validateRenewalDate(new Date(domain.expiryDate), fields.newExpiryDate);

  const previousExpiryDate = new Date(domain.expiryDate);
  const updated = await Domain.findOneAndUpdate(
    { _id: id, expiryDate: previousExpiryDate },
    { $set: { expiryDate: fields.newExpiryDate } },
    { new: true, runValidators: true },
  );
  if (!updated) {
    throw new HttpError(409, 'The domain expiry changed during renewal. Reload and try again.');
  }

  try {
    const records = await RenewalHistory.create([{
      domainId: updated._id,
      previousExpiryDate,
      newExpiryDate: fields.newExpiryDate,
      source: 'manual-confirmation',
      notes: fields.notes,
      timestamp: new Date(),
    }]);
    const renewal = records[0];
    return {
      domain: serializeDomain(updated),
      renewal: typeof renewal.toObject === 'function' ? renewal.toObject() : renewal,
    };
  } catch (error) {
    let restored;
    try {
      restored = await Domain.findOneAndUpdate(
        { _id: id, expiryDate: fields.newExpiryDate },
        { $set: { expiryDate: previousExpiryDate } },
        { new: true, runValidators: true },
      );
    } catch {
      console.error('Domain renewal compensation could not restore the previous expiry.');
      throw new HttpError(500, 'Renewal history failed to save and the domain expiry could not be restored; manual reconciliation is required.');
    }
    if (!restored) {
      console.error('Domain renewal compensation could not restore the previous expiry.');
      throw new HttpError(500, 'Renewal history failed to save and the domain expiry could not be restored; manual reconciliation is required.');
    }
    throw error;
  }
}

export async function renewDomain(id, fields) {
  validateDomainId(id);
  const session = await mongoose.startSession();
  try {
    let result;
    try {
      await session.withTransaction(async () => {
        result = await commitDomainRenewal(id, fields, session);
      });
      return result;
    } catch (error) {
      if (!isUnsupportedTransaction(error)) throw error;
      return await commitWithoutTransaction(id, fields);
    }
  } finally {
    await session.endSession();
  }
}

export async function listRenewals(filters) {
  const query = {};
  if (filters.resourceType === 'domain') {
    if (filters.resourceId) query.domainId = filters.resourceId;
  } else if (filters.resourceType === 'certificate') {
    if (filters.resourceId) query.certificateId = filters.resourceId;
  } else if (filters.resourceId) {
    query.$or = [
      { domainId: filters.resourceId },
      { certificateId: filters.resourceId },
    ];
  }

  const offset = (filters.page - 1) * filters.limit;
  const [records, total] = await Promise.all([
    RenewalHistory.find(query).sort({ timestamp: -1 }).skip(offset).limit(filters.limit).lean(),
    RenewalHistory.countDocuments(query),
  ]);
  const domainIds = [...new Set(records.filter((record) => record.domainId).map((record) => String(record.domainId)))];
  const certificateIds = [...new Set(records.filter((record) => record.certificateId).map((record) => String(record.certificateId)))];
  const [domains, certificates] = await Promise.all([
    domainIds.length
      ? Domain.find({ _id: { $in: domainIds } }).select('_id name').lean()
      : [],
    certificateIds.length
      ? Certificate.find({ _id: { $in: certificateIds } }).select('_id hostname').lean()
      : [],
  ]);
  const domainNames = new Map(domains.map((domain) => [String(domain._id), domain.name]));
  const certificateNames = new Map(certificates.map((certificate) => [String(certificate._id), certificate.hostname]));
  const data = records.map((record) => ({
    ...record,
    resourceType: record.domainId ? 'domain' : 'certificate',
    resourceId: String(record.domainId || record.certificateId),
    resourceName: record.domainId
      ? domainNames.get(String(record.domainId)) || String(record.domainId)
      : certificateNames.get(String(record.certificateId)) || String(record.certificateId),
  }));
  return { data, pagination: { page: filters.page, limit: filters.limit, total } };
}

