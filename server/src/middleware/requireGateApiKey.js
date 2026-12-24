import { createHash, timingSafeEqual } from 'node:crypto';
import { getGateApiKey } from '../config.js';

function equalSecret(left, right) {
  const leftDigest = createHash('sha256').update(left).digest();
  const rightDigest = createHash('sha256').update(right).digest();
  return timingSafeEqual(leftDigest, rightDigest);
}

export function requireGateApiKey(req, res, next) {
  const configuredKey = getGateApiKey();
  if (!configuredKey) {
    return res.status(503).json({
      result: 'FAIL',
      reasonCodes: ['GATE_NOT_CONFIGURED'],
      error: 'The deployment gate is not configured.',
    });
  }

  const suppliedKey = req.get('X-API-Key');
  if (typeof suppliedKey !== 'string' || !equalSecret(configuredKey, suppliedKey)) {
    return res.status(401).json({
      result: 'FAIL',
      reasonCodes: ['GATE_API_KEY_INVALID'],
      error: 'A valid deployment gate API key is required.',
    });
  }

  next();
}
