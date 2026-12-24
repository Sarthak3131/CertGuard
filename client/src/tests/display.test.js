import test from 'node:test';
import assert from 'node:assert/strict';
import { displayIssuer, driftLabel, driftTone } from '../utils/display.js';

test('certificate presentation distinguishes persisted and live issuers', () => {
  assert.equal(displayIssuer('CN=Example CA'), 'CN=Example CA');
  assert.equal(displayIssuer({ CN: 'Example CA', O: 'Example Org' }), 'Example CA · Example Org');
});

test('drift labels keep baseline observations out of warning tones', () => {
  assert.equal(driftLabel({ category: 'baseline', detected: false }), 'Baseline');
  assert.equal(driftTone({ category: 'baseline', detected: false }), 'sage');
  assert.equal(driftTone({ category: 'removed-san', severity: 'warning', detected: true }), 'warning');
});
