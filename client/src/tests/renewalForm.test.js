import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatValidityExtension,
  toRenewalPayload,
  validateRenewalForm,
  validityExtensionDays,
} from '../utils/renewalForm.js';

const now = new Date('2035-01-01T00:00:00.000Z');
const currentExpiry = '2035-06-01T00:00:00.000Z';

test('renewal validation requires a future expiry later than the current date', () => {
  assert.deepEqual(validateRenewalForm({
    newExpiryDate: '2035-05-01T00:00:00.000Z',
    notes: '',
  }, currentExpiry, now), {
    newExpiryDate: 'The new expiry date must be later than the current expiry.',
  });
  assert.equal(validateRenewalForm({
    newExpiryDate: '2034-01-01T00:00:00.000Z',
    notes: '',
  }, currentExpiry, now).newExpiryDate, 'The new expiry date must be in the future.');
});

test('renewal payload normalizes notes and extension duration', () => {
  const payload = toRenewalPayload({
    newExpiryDate: '2036-06-01T00:00',
    notes: '  Confirmation received  ',
  });
  assert.equal(payload.notes, 'Confirmation received');
  assert.match(payload.newExpiryDate, /Z$/);
  assert.equal(validityExtensionDays(currentExpiry, '2036-06-01T00:00:00.000Z'), 366);
  assert.equal(formatValidityExtension(currentExpiry, '2036-06-01T00:00:00.000Z'), '+366 days');
});
