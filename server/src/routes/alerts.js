import { Router } from 'express';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { requireDatabase } from '../middleware/requireDatabase.js';
import * as alertsController from '../controllers/alerts.js';

const router = Router();
router.use(requireDatabase);
router.get('/', asyncHandler(alertsController.list));

export default router;
