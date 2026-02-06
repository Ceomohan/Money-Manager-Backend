import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import {
  createTransaction,
  listTransactions,
  updateTransaction,
  deleteTransaction
} from '../controllers/transaction.controller.js';

const router = Router();

router.use(protect);

router.post('/', createTransaction);
router.get('/', listTransactions);
router.patch('/:id', updateTransaction);
router.delete('/:id', deleteTransaction);

export default router;
