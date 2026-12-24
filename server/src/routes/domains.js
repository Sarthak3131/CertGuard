import { Router } from 'express';
import { requireDatabase } from '../middleware/requireDatabase.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import * as domainsController from '../controllers/domains.js';
import * as renewalsController from '../controllers/renewals.js';

const router = Router();

router.use(requireDatabase);
router.get('/', asyncHandler(domainsController.list));
router.post('/', asyncHandler(domainsController.create));
router.post('/:id/renewals', asyncHandler(renewalsController.renewDomain));
router.get('/:id', asyncHandler(domainsController.getById));
router.patch('/:id', asyncHandler(domainsController.patch));
router.delete('/:id', asyncHandler(domainsController.remove));

export default router;
