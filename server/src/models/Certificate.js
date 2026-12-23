import mongoose from 'mongoose';
import {
  isValidHostname,
  normalizeHostname,
} from '../utils/domainName.js';

const certificateSchema = new mongoose.Schema({
  domainId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Domain',
    required: true,
    index: true,
  },
  hostname: {
    type: String,
    required: true,
    trim: true,
    set: normalizeHostname,
    validate: {
      validator: isValidHostname,
      message: 'A valid certificate hostname is required.',
    },
  },
  issuer: { type: String, required: true, trim: true, maxlength: 500 },
  fingerprint: { type: String, required: true, trim: true, maxlength: 256 },
  serial: { type: String, required: true, trim: true, maxlength: 256 },
  sans: {
    type: [{ type: String, trim: true, maxlength: 253 }],
    validate: {
      validator: (values) => Array.isArray(values) && values.every(isValidHostname),
      message: 'Every SAN must be a valid hostname or IP address.',
    },
  },
  validFrom: { type: Date, required: true },
  validTo: {
    type: Date,
    required: true,
    validate: {
      validator(value) {
        return !this.validFrom || value > this.validFrom;
      },
      message: 'Certificate validTo must be after validFrom.',
    },
  },
  trustStatus: {
    type: String,
    enum: ['trusted', 'untrusted', 'unknown'],
    required: true,
  },
  scannedAt: { type: Date, required: true, default: Date.now },
}, {
  strict: 'throw',
});

certificateSchema.index({ domainId: 1, fingerprint: 1 }, { unique: true });

export const Certificate = mongoose.models.Certificate
  || mongoose.model('Certificate', certificateSchema);
