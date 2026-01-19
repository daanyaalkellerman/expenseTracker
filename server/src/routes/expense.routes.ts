import { Router } from 'express';
import {
  getExpenses,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
  getAnalytics
} from '../controllers/expense.controller';

const router = Router();

router.get('/', getExpenses);
router.get('/analytics', getAnalytics);
router.get('/:id', getExpenseById);
router.post('/', createExpense);
router.put('/:id', updateExpense);
router.delete('/:id', deleteExpense);

export default router;