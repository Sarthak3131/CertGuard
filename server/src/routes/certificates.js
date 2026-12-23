import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import * as certificatesController from '../controllers/certificates.js';

const router = Router();
const scanRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many certificate scan requests.' },
});

router.use(requireDatabase);
router.get('/', asyncHandler(certificatesController.list));
router.post('/', scanRateLimit, asyncHandler(certificatesController.create));
router.get('/:id', asyncHandler(certificatesController.getById));
router.delete('/:id', asyncHandler(certificatesController.remove));
router.post('/:id/scan', scanRateLimit, asyncHandler(certificatesController.scan));

export default router;
