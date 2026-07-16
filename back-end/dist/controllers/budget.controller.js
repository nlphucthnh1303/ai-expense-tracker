"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeBudgets = exports.deleteBudget = exports.updateBudget = exports.createBudget = exports.getBudgets = void 0;
const db_1 = require("../db");
const client_1 = require("../generated/prisma/client");
const getBudgets = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const budgets = await db_1.prisma.budget.findMany({
            where: { userId },
            include: { category: true }
        });
        // Calculate spent for each budget
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth();
        // Start of the month
        const startOfMonth = new Date(currentYear, currentMonth, 1);
        const formattedBudgets = await Promise.all(budgets.map(async (b) => {
            // Find total expenses in this category for the current period
            const agg = await db_1.prisma.transaction.aggregate({
                _sum: {
                    amount: true
                },
                where: {
                    userId,
                    categoryId: b.categoryId,
                    type: client_1.CategoryType.EXPENSE,
                    date: {
                        gte: startOfMonth
                    }
                }
            });
            return {
                id: b.id,
                amount: b.amount,
                period: b.period.toLowerCase(),
                spent: agg._sum.amount || 0,
                category_id: b.categoryId,
                category_name: b.category.name,
                category_icon: b.category.icon,
                category_color: b.category.color,
                category_type: b.category.type.toLowerCase(),
            };
        }));
        res.json(formattedBudgets);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch budgets' });
    }
};
exports.getBudgets = getBudgets;
const createBudget = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const { categoryId, amount, period } = req.body;
        const newBudget = await db_1.prisma.budget.create({
            data: {
                userId,
                categoryId,
                amount: Number(amount),
                period: period.toUpperCase()
            },
            include: { category: true }
        });
        res.status(201).json({
            id: newBudget.id,
            amount: newBudget.amount,
            period: newBudget.period.toLowerCase(),
            spent: 0,
            category_id: newBudget.categoryId,
            category_name: newBudget.category.name,
            category_icon: newBudget.category.icon,
            category_color: newBudget.category.color,
        });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to create budget' });
    }
};
exports.createBudget = createBudget;
const updateBudget = async (req, res) => {
    try {
        const userId = req.user?.userId;
        const { id } = req.params;
        const { amount, period } = req.body;
        const updated = await db_1.prisma.budget.update({
            where: { id: id },
            data: {
                ...(amount && { amount: Number(amount) }),
                ...(period && { period: period.toUpperCase() })
            },
            include: { category: true }
        });
        res.json({
            id: updated.id,
            amount: updated.amount,
            period: updated.period.toLowerCase(),
            category_id: updated.categoryId,
            category_name: updated.category.name,
            category_icon: updated.category.icon,
            category_color: updated.category.color,
        });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to update budget' });
    }
};
exports.updateBudget = updateBudget;
const deleteBudget = async (req, res) => {
    try {
        const { id } = req.params;
        await db_1.prisma.budget.delete({ where: { id: id } });
        res.json({ message: 'Budget deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to delete budget' });
    }
};
exports.deleteBudget = deleteBudget;
const analyzeBudgets = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        // Stub for "AI Budget Verdicts"
        const analyses = [
            { budgetId: 1, status: 'good', message: 'Good job staying within budget. (Placeholder for real Gemini integration)' },
        ];
        res.json({ analyses });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to analyze budgets' });
    }
};
exports.analyzeBudgets = analyzeBudgets;
