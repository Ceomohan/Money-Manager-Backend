import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { createTransfer, listTransfers, getTransferById } from '../controllers/transfer.controller.js';

const router = Router();

router.use(protect);

router.post('/', createTransfer);
router.get('/', listTransfers);
router.get('/:id', getTransferById);

export default router;

