import mongoose from 'mongoose';
import { isValidDomainName, normalizeDomainName } from '../utils/domainName.js';

const domainSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    set: normalizeDomainName,
    validate: {
      validator: isValidDomainName,
      message: 'A valid domain name is required.',
    },
  },
  registrar: { type: String, trim: true, maxlength: 200 },
  expiryDate: { type: Date, required: true },
  environment: { type: String, required: true, trim: true, maxlength: 100 },
  autoRenewal: { type: Boolean, default: false },
  notes: { type: String, trim: true, maxlength: 2000 },
}, {
  timestamps: true,
  strict: 'throw',
});

domainSchema.index({ name: 1 }, { unique: true });

export const Domain = mongoose.models.Domain || mongoose.model('Domain', domainSchema);
