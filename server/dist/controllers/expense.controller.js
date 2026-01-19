"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAnalytics = exports.deleteExpense = exports.updateExpense = exports.createExpense = exports.getExpenseById = exports.getExpenses = void 0;
const connection_1 = require("../database/connection");
const getExpenses = async (req, res) => {
    try {
        const userId = req.user?.id;
        const expenses = await (0, connection_1.db)('expenses')
            .where({ user_id: userId })
            .orderBy('date', 'desc')
            .select('*');
        res.json(expenses);
    }
    catch (error) {
        console.error('Get expenses error:', error);
        res.status(500).json({ error: 'Server error' });
    }
};
exports.getExpenses = getExpenses;
const getExpenseById = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user?.id;
        const expense = await (0, connection_1.db)('expenses')
            .where({ id, user_id: userId })
            .first();
        if (!expense) {
            return res.status(404).json({ error: 'Expense not found' });
        }
        res.json(expense);
    }
    catch (error) {
        console.error('Get expense by id error:', error);
        res.status(500).json({ error: 'Server error' });
    }
};
exports.getExpenseById = getExpenseById;
const createExpense = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { amount, description, category, date } = req.body;
        // Validate input
        if (!amount || !description || !category || !date) {
            return res.status(400).json({ error: 'All fields are required' });
        }
        const [expenseId] = await (0, connection_1.db)('expenses').insert({
            user_id: userId,
            amount,
            description,
            category,
            date,
            created_at: new Date()
        });
        const expense = await (0, connection_1.db)('expenses').where({ id: expenseId }).first();
        res.status(201).json(expense);
    }
    catch (error) {
        console.error('Create expense error:', error);
        res.status(500).json({ error: 'Server error' });
    }
};
exports.createExpense = createExpense;
const updateExpense = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user?.id;
        const { amount, description, category, date } = req.body;
        // Check if expense exists and belongs to user
        const existingExpense = await (0, connection_1.db)('expenses')
            .where({ id, user_id: userId })
            .first();
        if (!existingExpense) {
            return res.status(404).json({ error: 'Expense not found' });
        }
        await (0, connection_1.db)('expenses')
            .where({ id, user_id: userId })
            .update({
            amount,
            description,
            category,
            date,
            updated_at: new Date()
        });
        const updatedExpense = await (0, connection_1.db)('expenses').where({ id }).first();
        res.json(updatedExpense);
    }
    catch (error) {
        console.error('Update expense error:', error);
        res.status(500).json({ error: 'Server error' });
    }
};
exports.updateExpense = updateExpense;
const deleteExpense = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user?.id;
        const deleted = await (0, connection_1.db)('expenses')
            .where({ id, user_id: userId })
            .delete();
        if (!deleted) {
            return res.status(404).json({ error: 'Expense not found' });
        }
        res.json({ message: 'Expense deleted successfully' });
    }
    catch (error) {
        console.error('Delete expense error:', error);
        res.status(500).json({ error: 'Server error' });
    }
};
exports.deleteExpense = deleteExpense;
const getAnalytics = async (req, res) => {
    try {
        const userId = req.user?.id;
        const { startDate, endDate } = req.query;
        let query = (0, connection_1.db)('expenses').where({ user_id: userId });
        // Apply date filters if provided
        if (startDate) {
            query = query.where('date', '>=', startDate);
        }
        if (endDate) {
            query = query.where('date', '<=', endDate);
        }
        const expenses = await query.select('*');
        // Calculate analytics
        const totalAmount = expenses.reduce((sum, expense) => sum + Number(expense.amount), 0);
        const averageAmount = expenses.length > 0 ? totalAmount / expenses.length : 0;
        // Group by category
        const categoryData = expenses.reduce((acc, expense) => {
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
        const monthlyData = expenses.reduce((acc, expense) => {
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
    }
    catch (error) {
        console.error('Analytics error:', error);
        res.status(500).json({ error: 'Server error' });
    }
};
exports.getAnalytics = getAnalytics;
