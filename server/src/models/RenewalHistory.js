import mongoose from 'mongoose';

const renewalHistorySchema = new mongoose.Schema({
  domainId: { type: mongoose.Schema.Types.ObjectId, ref: 'Domain' },
  certificateId: { type: mongoose.Schema.Types.ObjectId, ref: 'Certificate' },
  previousExpiryDate: { type: Date, required: true },
  newExpiryDate: {
    type: Date,
    required: true,
    validate: {
      validator(value) {
        return !this.previousExpiryDate || value > this.previousExpiryDate;
      },
      message: 'newExpiryDate must be after previousExpiryDate.',
    },
  },
  source: {
    type: String,
    enum: ['manual-confirmation', 'certificate-observation', 'legacy'],
    required: true,
    default: 'legacy',
  },
  notes: { type: String, trim: true, maxlength: 2000 },
  timestamp: { type: Date, required: true, default: Date.now },
}, {
  strict: 'throw',
});

renewalHistorySchema.pre('validate', function validateReference() {
  if (Boolean(this.domainId) === Boolean(this.certificateId)) {
    this.invalidate('domainId', 'Provide exactly one domainId or certificateId reference.');
  }
});

renewalHistorySchema.index({ domainId: 1, timestamp: -1 });
renewalHistorySchema.index({ certificateId: 1, timestamp: -1 });
renewalHistorySchema.index(
  { domainId: 1, previousExpiryDate: 1, newExpiryDate: 1 },
  { unique: true, partialFilterExpression: { domainId: { $type: 'objectId' } } },
);
renewalHistorySchema.index(
  { certificateId: 1, previousExpiryDate: 1, newExpiryDate: 1 },
  { unique: true, partialFilterExpression: { certificateId: { $type: 'objectId' } } },
);

export const RenewalHistory = mongoose.models.RenewalHistory
  || mongoose.model('RenewalHistory', renewalHistorySchema);
