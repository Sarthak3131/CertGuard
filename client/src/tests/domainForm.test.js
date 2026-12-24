import test from 'node:test';
import assert from 'node:assert/strict';
import { toDomainPayload, validateDomainForm } from '../utils/domainForm.js';

const validForm = {
  name: ' Example.COM. ',
  registrar: ' Example Registrar ',
  environment: ' production ',
  expiryDate: '2035-01-01T10:30',
  autoRenewal: true,
  notes: ' Renewal contact recorded ',
};

test('domain form validation rejects invalid hostnames and missing required data', () => {
  assert.deepEqual(validateDomainForm({ ...validForm, name: 'https://example.com', environment: '', expiryDate: '' }), {
    name: 'Enter a valid domain name, such as example.com.',
    environment: 'Environment is required.',
    expiryDate: 'Enter a valid manually sourced expiry date.',
  });
});

test('domain payloads normalize names and include only normalized values', () => {
  const payload = toDomainPayload(validForm);
  assert.equal(payload.name, 'example.com');
  assert.equal(payload.environment, 'production');
  assert.equal(payload.registrar, 'Example Registrar');
  assert.equal(payload.autoRenewal, true);
  assert.equal(payload.notes, 'Renewal contact recorded');
  assert.match(payload.expiryDate, /Z$/);
});
