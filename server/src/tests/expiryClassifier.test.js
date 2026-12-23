import { describe, expect, test } from 'vitest';
import { classifyExpiry } from '../utils/expiryClassifier.js';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('classifyExpiry', () => {
  const now = new Date('2030-01-01T12:00:00.000Z');

  test.each([
    [-1, 'Expired'],
    [0, 'Expired'],
    [1, 'Critical'],
    [7 * DAY_MS, 'Critical'],
    [7 * DAY_MS + 1, 'Warning'],
    [15 * DAY_MS, 'Warning'],
    [15 * DAY_MS + 1, 'Expiring Soon'],
    [30 * DAY_MS, 'Expiring Soon'],
    [30 * DAY_MS + 1, 'Healthy'],
  ])('classifies an expiry exactly %s ms from now', (offset, expected) => {
    expect(classifyExpiry(new Date(now.getTime() + offset), now)).toBe(expected);
  });

  test('rejects invalid date inputs', () => {
    expect(() => classifyExpiry('not-a-date', now)).toThrow(TypeError);
    expect(() => classifyExpiry(null, now)).toThrow(TypeError);
  });
});
