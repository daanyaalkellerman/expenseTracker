import { Request, Response } from 'express';
import { db } from '../database/connection';
import { AuthRequest } from '../middleware/auth.middleware';

interface ExpenseRequest extends AuthRequest {
  body: {
    amount: number;
    description: string;
    category: string;
    date: string;
  };
}

export const getExpenses = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const expenses = await db('expenses')
      .where({ user_id: userId })
      .orderBy('date', 'desc')
      .select('*');

    res.json(expenses);
  } catch (error) {
    console.error('Get expenses error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

export const getExpenseById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const expense = await db('expenses')
      .where({ id, user_id: userId })
      .first();

    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.json(expense);
  } catch (error) {
    console.error('Get expense by id error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

export const createExpense = async (req: ExpenseRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const { amount, description, category, date } = req.body;

    // Validate input
    if (!amount || !description || !category || !date) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    const [expenseId] = await db('expenses').insert({
      user_id: userId,
      amount,
      description,
      category,
      date,
      created_at: new Date()
    });

    const expense = await db('expenses').where({ id: expenseId }).first();
    res.status(201).json(expense);
  } catch (error) {
    console.error('Create expense error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

export const updateExpense = async (req: ExpenseRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const { amount, description, category, date } = req.body;

    // Check if expense exists and belongs to user
    const existingExpense = await db('expenses')
      .where({ id, user_id: userId })
      .first();

    if (!existingExpense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    await db('expenses')
      .where({ id, user_id: userId })
      .update({
        amount,
        description,
        category,
        date,
        updated_at: new Date()
      });

    const updatedExpense = await db('expenses').where({ id }).first();
    res.json(updatedExpense);
  } catch (error) {
    console.error('Update expense error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

export const deleteExpense = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    const deleted = await db('expenses')
      .where({ id, user_id: userId })
      .delete();

    if (!deleted) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    res.json({ message: 'Expense deleted successfully' });
  } catch (error) {
    console.error('Delete expense error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};

export const getAnalytics = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    const { startDate, endDate } = req.query;

    let query = db('expenses').where({ user_id: userId });

    // Apply date filters if provided
    if (startDate) {
      query = query.where('date', '>=', startDate as string);
    }
    if (endDate) {
      query = query.where('date', '<=', endDate as string);
    }

    const expenses = await query.select('*');

    // Calculate analytics
    const totalAmount = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
    const averageAmount = expenses.length > 0 ? totalAmount / expenses.length : 0;

    // Group by category
    const categoryData = expenses.reduce((acc: any, expense) => {
      if (!acc[expense.category]) {
        acc[expense.category] = {
          total: 0,
          count: 0
        };
      }
      acc[expense.category].total += Number(expense.amount);
      acc[expense.category].count += 1;
      return acc;
    }, {});

    // Group by month
    const monthlyData = expenses.reduce((acc: any, expense) => {
      const date = new Date(expense.date);
      const monthYear = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      
      if (!acc[monthYear]) {
        acc[monthYear] = {
          total: 0,
          count: 0
        };
      }
      acc[monthYear].total += Number(expense.amount);
      acc[monthYear].count += 1;
      return acc;
    }, {});

    res.json({
      summary: {
        totalExpenses: expenses.length,
        totalAmount,
        averageAmount
      },
      categories: categoryData,
      monthly: monthlyData,
      expenses: expenses.slice(0, 10) // Return last 10 expenses
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: 'Server error' });
  }
};