import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import {
  getSummary,
  getMonthly,
  getYearly,
  getByCategory,
  getByDivision
} from '../controllers/report.controller.js';

const router = Router();

router.use(protect);

router.get('/summary', getSummary);
router.get('/monthly', getMonthly);
router.get('/yearly', getYearly);
router.get('/category', getByCategory);
router.get('/division', getByDivision);

export default router;
