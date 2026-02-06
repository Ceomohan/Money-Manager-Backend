import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { createAccount, listAccounts, updateAccount, deleteAccount } from '../controllers/account.controller.js';

const router = Router();

router.use(protect);

router.post('/', createAccount);
router.get('/', listAccounts);
router.put('/:id', updateAccount);
router.delete('/:id', deleteAccount);

export default router;

