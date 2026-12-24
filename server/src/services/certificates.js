import mongoose from 'mongoose';
import { z } from 'zod';
import { Certificate } from '../models/Certificate.js';
import { Domain } from '../models/Domain.js';
import { RenewalHistory } from '../models/RenewalHistory.js';
import { ScanHistory } from '../models/ScanHistory.js';
import { inspectSsl } from './ssl.js';
import { classifyExpiry } from '../utils/expiryClassifier.js';
import { compareCertificateSnapshots, normalizeCertificateSnapshot } from '../utils/certificateDrift.js';
import { HttpError } from '../utils/HttpError.js';
import { normalizeDomainName } from '../utils/domainName.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const certificateScanLocks = new Map();
const certificateStateFields = [
  'issuer',
  'serial',
  'fingerprint',
  'sans',
  'validFrom',
  'validTo',
  'trustStatus',
  'scannedAt',
  'drift',
];
const scanResultSchema = z.object({
  issuer: z.union([z.string().min(1), z.record(z.string(), z.unknown())]),
  serial: z.string().min(1),
  fingerprint256: z.string().min(1),
  sans: z.array(z.string()).default([]),
  validFrom: z.string().datetime({ offset: true }),
  validTo: z.string().datetime({ offset: true }),
  trustStatus: z.enum(['trusted', 'untrusted', 'unknown']),
});

function assertId(id) {
  if (!/^[a-f\d]{24}$/i.test(id)) {
    throw new HttpError(400, 'A valid certificate ID is required.');
  }
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function expiryStatusRange(status, now) {
  const after = (days) => new Date(now.getTime() + days * DAY_MS);
  switch (status) {
    case 'Expired': return { $lte: now };
    case 'Critical': return { $gt: now, $lte: after(7) };
    case 'Warning': return { $gt: after(7), $lte: after(15) };
    case 'Expiring Soon': return { $gt: after(15), $lte: after(30) };
    case 'Healthy': return { $gt: after(30) };
    default: return undefined;
  }
}

function serializeCertificate(certificate, now = new Date()) {
  const value = typeof certificate.toObject === 'function'
    ? certificate.toObject()
    : certificate;
  return { ...value, expiryStatus: classifyExpiry(value.validTo, now) };
}

function validatedObservation(hostname, observation) {
  const valid = scanResultSchema.safeParse(observation);
  if (!valid.success) {
    throw new HttpError(502, 'The TLS service returned incomplete certificate metadata.');
  }

  const snapshot = normalizeCertificateSnapshot(hostname, valid.data);
  if (
    !snapshot.hostname
    || !snapshot.fingerprint
    || !snapshot.serial
    || !Number.isFinite(snapshot.validFrom.getTime())
    || !Number.isFinite(snapshot.validTo.getTime())
    || snapshot.validTo <= snapshot.validFrom
  ) {
    throw new HttpError(502, 'The TLS service returned invalid certificate metadata.');
  }
  return snapshot;
}

function mapDrift(drift) {
  return {
    detected: drift.detected,
    severity: drift.severity,
    category: drift.category,
    changedFields: drift.changedFields,
  };
}

function withCertificateScanLock(id, operation) {
  const key = String(id);
  const previous = certificateScanLocks.get(key) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => { release = resolve; });
  certificateScanLocks.set(key, current);

  return (async () => {
    await previous;
    try {
      return await operation();
    } finally {
      release();
      if (certificateScanLocks.get(key) === current) {
        certificateScanLocks.delete(key);
      }
    }
  })();
}

function captureCertificateState(certificate) {
  return Object.fromEntries(certificateStateFields.map((field) => [field, certificate[field]]));
}

function restoreCertificateState(certificate, state) {
  Object.assign(certificate, state);
}

function attachSession(query, session) {
  return session && typeof query?.session === 'function' ? query.session(session) : query;
}

function isUnsupportedTransaction(error) {
  const message = String(error?.message || '').toLowerCase();
  return (error?.code === 20 || error?.codeName === 'IllegalOperation')
    && message.includes('transaction');
}

async function persistSuccessfulScan(certificate, snapshot, scannedAt, session) {
  let previousScanQuery = ScanHistory.findOne({ certificateId: certificate._id })
    .sort({ scannedAt: -1 });
  previousScanQuery = attachSession(previousScanQuery, session);
  const previousScan = await previousScanQuery.lean();
  const previousSnapshot = previousScan?.normalizedSnapshot;
  const drift = previousScan
    ? compareCertificateSnapshots(previousSnapshot, snapshot)
    : { detected: false, severity: 'none', category: 'baseline', changedFields: [] };
  const isLikelyRenewal = Boolean(
    previousSnapshot
    && previousSnapshot.fingerprint !== snapshot.fingerprint
    && snapshot.validTo > new Date(previousSnapshot.validTo)
    && snapshot.trustStatus === 'trusted',
  );
  const renewalFields = isLikelyRenewal ? {
    certificateId: certificate._id,
    previousExpiryDate: new Date(previousSnapshot.validTo),
    newExpiryDate: snapshot.validTo,
  } : null;
  let renewalExists = false;
  if (renewalFields) {
    renewalExists = Boolean(await attachSession(
      RenewalHistory.exists(renewalFields),
      session,
    ));
  }

  const scanFields = {
    certificateId: certificate._id,
    normalizedSnapshot: snapshot,
    drift,
    scannedAt,
  };
  const stateBeforeScan = captureCertificateState(certificate);

  if (session) {
    await ScanHistory.create([scanFields], { session });
    Object.assign(certificate, snapshot, {
      scannedAt,
      drift: { ...mapDrift(drift), observedAt: scannedAt },
    });
    await certificate.save({ session });
    if (renewalFields && !renewalExists) {
      await RenewalHistory.create([{
        ...renewalFields,
        source: 'certificate-observation',
        timestamp: scannedAt,
      }], { session });
    }
    return { data: serializeCertificate(certificate), drift: mapDrift(drift) };
  }

  let createdScan;
  let certificateChanged = false;
  try {
    createdScan = await ScanHistory.create(scanFields);
    Object.assign(certificate, snapshot, {
      scannedAt,
      drift: { ...mapDrift(drift), observedAt: scannedAt },
    });
    certificateChanged = true;
    await certificate.save();
    if (renewalFields && !renewalExists) {
      await RenewalHistory.create({
        ...renewalFields,
        source: 'certificate-observation',
        timestamp: scannedAt,
      });
    }
  } catch (error) {
    restoreCertificateState(certificate, stateBeforeScan);
    let compensationFailed = false;
    if (certificateChanged) {
      try {
        await certificate.save();
      } catch {
        compensationFailed = true;
      }
    }
    if (createdScan?._id) {
      try {
        await ScanHistory.deleteOne({ _id: createdScan._id });
      } catch {
        compensationFailed = true;
      }
    }
    if (compensationFailed) {
      console.error('Certificate rescan compensation failed; manual reconciliation is required.');
      throw new HttpError(
        500,
        'Certificate rescan persistence failed and compensation was incomplete; manual reconciliation is required.',
      );
    }
    throw error;
  }

  return { data: serializeCertificate(certificate), drift: mapDrift(drift) };
}

async function findDomainForHostname(domainId, hostname) {
  assertId(domainId);
  const domain = await Domain.findById(domainId).lean();
  if (!domain) {
    throw new HttpError(404, 'Domain not found.');
  }

  if (hostname !== domain.name && !hostname.endsWith(`.${domain.name}`)) {
    throw new HttpError(400, 'Hostname must be the domain or one of its subdomains.');
  }
  return domain;
}

export async function listCertificates(filters) {
  const now = new Date();
  const query = {};
  if (filters.domainId) query.domainId = filters.domainId;
  if (filters.trustStatus) query.trustStatus = filters.trustStatus;
  if (filters.q) {
    const search = new RegExp(escapeRegex(filters.q), 'i');
    query.$or = [{ hostname: search }, { issuer: search }, { serial: search }];
  }

  const validTo = {};
  if (filters.expiryAfter) validTo.$gte = filters.expiryAfter;
  if (filters.expiryBefore) validTo.$lte = filters.expiryBefore;
  if (filters.expiryStatus) Object.assign(validTo, expiryStatusRange(filters.expiryStatus, now));
  if (Object.keys(validTo).length) query.validTo = validTo;

  const offset = (filters.page - 1) * filters.limit;
  const sort = { [filters.sort]: filters.order === 'desc' ? -1 : 1 };
  const [certificates, total] = await Promise.all([
    Certificate.find(query).sort(sort).skip(offset).limit(filters.limit).lean(),
    Certificate.countDocuments(query),
  ]);
  return {
    data: certificates.map((certificate) => serializeCertificate(certificate, now)),
    pagination: { page: filters.page, limit: filters.limit, total },
  };
}

export async function createCertificate({ domainId, hostname }) {
  hostname = normalizeDomainName(hostname);
  await findDomainForHostname(domainId, hostname);

  if (await Certificate.exists({ domainId, hostname })) {
    throw new HttpError(409, 'A certificate is already tracked for this domain and hostname.');
  }

  const snapshot = validatedObservation(hostname, await inspectSsl(hostname));
  const scannedAt = new Date();
  const certificate = await Certificate.create({
    domainId,
    ...snapshot,
    scannedAt,
    drift: {
      detected: false,
      severity: 'none',
      category: 'baseline',
      changedFields: [],
      observedAt: scannedAt,
    },
  });
  await ScanHistory.create({
    certificateId: certificate._id,
    normalizedSnapshot: snapshot,
    drift: { detected: false, severity: 'none', category: 'baseline', changedFields: [] },
    scannedAt,
  });
  return serializeCertificate(certificate);
}

export async function getCertificate(id) {
  assertId(id);
  const certificate = await Certificate.findById(id).lean();
  if (!certificate) throw new HttpError(404, 'Certificate not found.');
  const scanHistory = await ScanHistory.find({ certificateId: id })
    .sort({ scannedAt: -1 })
    .limit(100)
    .lean();
  return {
    ...serializeCertificate(certificate),
    scanHistory,
    scanHistoryLimit: 100,
  };
}

export async function scanCertificate(id) {
  assertId(id);
  return withCertificateScanLock(id, async () => {
    const certificate = await Certificate.findById(id);
    if (!certificate) throw new HttpError(404, 'Certificate not found.');

    // Keep network failures outside persistence so the last successful observation remains intact.
    const snapshot = validatedObservation(certificate.hostname, await inspectSsl(certificate.hostname));
    const scannedAt = new Date();
    const initialState = captureCertificateState(certificate);
    const session = await mongoose.startSession();
    try {
      let result;
      try {
        await session.withTransaction(async () => {
          restoreCertificateState(certificate, initialState);
          result = await persistSuccessfulScan(certificate, snapshot, scannedAt, session);
        });
        return result;
      } catch (error) {
        restoreCertificateState(certificate, initialState);
        if (!isUnsupportedTransaction(error)) throw error;
        return await persistSuccessfulScan(certificate, snapshot, scannedAt, null);
      }
    } finally {
      await session.endSession();
    }
  });
}

export async function deleteCertificate(id) {
  assertId(id);
  const [hasScans, hasRenewals] = await Promise.all([
    ScanHistory.exists({ certificateId: id }),
    RenewalHistory.exists({ certificateId: id }),
  ]);
  if (hasScans || hasRenewals) {
    throw new HttpError(409, 'Certificate has associated scan or renewal history records.');
  }

  const certificate = await Certificate.findByIdAndDelete(id).lean();
  if (!certificate) throw new HttpError(404, 'Certificate not found.');
}
