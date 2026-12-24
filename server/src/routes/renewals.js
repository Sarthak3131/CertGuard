import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import * as renewalsController from '../controllers/renewals.js';

const router = Router();

router.use(requireDatabase);
router.get('/', asyncHandler(renewalsController.list));

export default router;
