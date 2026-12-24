import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireGateApiKey } from '../middleware/requireGateApiKey.js';
import * as gateController from '../controllers/gate.js';

const router = Router();
const gateRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { result: 'FAIL', reasonCodes: ['RATE_LIMITED'], error: 'Too many deployment gate checks.' },
});

router.post('/check', gateRateLimit, requireGateApiKey, asyncHandler(gateController.check));

export default router;
