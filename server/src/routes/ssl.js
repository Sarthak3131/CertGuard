import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../middleware/asyncHandler.js';
import * as sslController from '../controllers/ssl.js';

const router = Router();

router.post('/inspect', rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many SSL inspection requests.' },
}), asyncHandler(sslController.inspect));

export default router;
