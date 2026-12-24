import test from 'node:test';
import assert from 'node:assert/strict';
import { api, getAllDomains, getApiErrorMessage } from '../services/api.js';

test('API errors prefer a safe server message', () => {
  assert.equal(getApiErrorMessage({
    response: { status: 409, data: { error: 'Certificate has retained history.' } },
  }), 'Certificate has retained history.');
});

test('API failures explain common status codes and network errors', () => {
  assert.match(getApiErrorMessage({ response: { status: 429, data: {} } }), /limit/);
  assert.match(getApiErrorMessage({ response: { status: 503, data: {} } }), /database/);
  assert.match(getApiErrorMessage({ code: 'ECONNABORTED' }), /timed out/);
  assert.match(getApiErrorMessage(new Error('network')), /backend could not be reached/);
});

test('all-domain statistics load every server-paginated page', async () => {
  const original = api.domains;
  const requests = [];
  const firstPage = Array.from({ length: 100 }, (_, index) => ({ _id: `domain-${index}` }));
  api.domains = async ({ page, limit }) => {
    requests.push({ page, limit });
    return {
      data: page === 1 ? firstPage : [{ _id: 'domain-100' }],
      pagination: { page, limit, total: 101 },
    };
  };

  try {
    const result = await getAllDomains();
    assert.equal(result.length, 101);
    assert.equal(result.at(-1)._id, 'domain-100');
    assert.deepEqual(requests.map(({ page }) => page), [1, 2]);
  } finally {
    api.domains = original;
  }
});
