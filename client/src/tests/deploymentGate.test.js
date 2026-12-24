import test from 'node:test';
import assert from 'node:assert/strict';
import {
  deploymentGateReason,
  extractDeploymentGateResult,
  formatGateValidity,
} from '../utils/deploymentGate.js';

test('deployment gate utility extracts pass and HTTP failure results safely', () => {
  const pass = { result: 'PASS', reasonCodes: [] };
  const failure = { response: { data: { result: 'FAIL', reasonCodes: ['UNTRUSTED_CERTIFICATE'] } } };
  assert.deepEqual(extractDeploymentGateResult({ data: pass }), pass);
  assert.deepEqual(extractDeploymentGateResult(failure), failure.response.data);
  assert.equal(extractDeploymentGateResult({ data: { message: 'not a gate result' } }), null);
});

test('deployment gate reasons and exact remaining validity have readable labels', () => {
  assert.match(deploymentGateReason('INSUFFICIENT_VALIDITY'), /minimum remaining validity/);
  assert.equal(formatGateValidity(2 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000), '2 days, 1 hour');
  assert.equal(formatGateValidity(-1), 'Expired');
  assert.equal(formatGateValidity(null), 'Unavailable');
});
