import mongoose from 'mongoose';
import { isValidHostname, normalizeHostname } from '../utils/domainName.js';

const snapshotSchema = new mongoose.Schema({
  hostname: {
    type: String,
    required: true,
    trim: true,
    set: normalizeHostname,
    validate: {
      validator: isValidHostname,
      message: 'A valid snapshot hostname is required.',
    },
  },
  issuer: { type: String, required: true, trim: true },
  fingerprint: { type: String, required: true, trim: true },
  serial: { type: String, required: true, trim: true },
  sans: {
    type: [{ type: String, trim: true, maxlength: 253 }],
    validate: {
      validator: (values) => Array.isArray(values) && values.every(isValidHostname),
      message: 'Every snapshot SAN must be a valid hostname or IP address.',
    },
  },
  validFrom: { type: Date, required: true },
  validTo: { type: Date, required: true },
  trustStatus: { type: String, enum: ['trusted', 'untrusted', 'unknown'], required: true },
}, { _id: false, strict: 'throw' });

const driftSchema = new mongoose.Schema({
  detected: { type: Boolean, default: false },
  severity: {
    type: String,
    enum: ['none', 'informational', 'warning', 'critical'],
    default: 'none',
  },
  category: {
    type: String,
    enum: [
      'baseline',
      'unchanged',
      'normal-renewal',
      'issuer-change',
      'removed-san',
      'certificate-change',
      'invalid-certificate',
    ],
    default: 'baseline',
  },
  changedFields: [{ type: String, trim: true }],
}, { _id: false, strict: 'throw' });

const scanHistorySchema = new mongoose.Schema({
  certificateId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Certificate',
    required: true,
    index: true,
  },
  normalizedSnapshot: { type: snapshotSchema, required: true },
  drift: { type: driftSchema, default: () => ({}) },
  scannedAt: { type: Date, required: true, default: Date.now, index: true },
}, {
  strict: 'throw',
});

scanHistorySchema.index({ certificateId: 1, scannedAt: -1 });

export const ScanHistory = mongoose.models.ScanHistory
  || mongoose.model('ScanHistory', scanHistorySchema);
