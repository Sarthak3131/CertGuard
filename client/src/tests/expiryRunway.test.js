import test from 'node:test';
import assert from 'node:assert/strict';
import {
  combineExpirations,
  getRemainingDays,
  getRunwayPosition,
  splitRunway,
} from '../utils/expiryRunway.js';

const now = new Date('2035-01-01T12:00:00.000Z');
const day = 24 * 60 * 60 * 1000;

test('remaining days and timeline positions use exact timestamps', () => {
  assert.equal(getRemainingDays(new Date(now.getTime() + day), now), 1);
  assert.equal(getRemainingDays(new Date(now.getTime() - 1), now), -1);
  assert.equal(getRunwayPosition(new Date(now.getTime() + 15 * day), now, 30), 50);
  assert.equal(getRunwayPosition(new Date(now.getTime() + 15 * day), now, 45), null);
});

test('combined runway sorts both inventory types and groups overdue/range/later records', () => {
  const resources = combineExpirations([
    { _id: 'domain', name: 'example.com', expiryDate: new Date(now.getTime() + 5 * day), expiryStatus: 'Critical' },
  ], [
    { _id: 'cert', hostname: 'www.example.com', validTo: new Date(now.getTime() - day), expiryStatus: 'Expired' },
    { _id: 'later', hostname: 'later.example.com', validTo: new Date(now.getTime() + 40 * day), expiryStatus: 'Healthy' },
  ]);
  const groups = splitRunway(resources, now, 30);

  assert.deepEqual(groups.overdue.map((item) => item.id), ['certificate-cert']);
  assert.deepEqual(groups.inRange.map((item) => item.id), ['domain-domain']);
  assert.deepEqual(groups.later.map((item) => item.id), ['certificate-later']);
});
