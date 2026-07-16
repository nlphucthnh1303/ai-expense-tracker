"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyzeTransactions = exports.deleteTransaction = exports.updateTransaction = exports.createTransaction = exports.getTransactions = void 0;
const db_1 = require("../db");
const getTransactions = async (req, res) => {
    try {
        const userId = req.user?.userId;
        const { type, startDate, endDate, categoryId } = req.query;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        // Base where clause
        const whereClause = { userId };
        if (type) {
            whereClause.type = type.toUpperCase();
        }
        if (categoryId) {
            whereClause.categoryId = categoryId;
        }
        if (startDate || endDate) {
            whereClause.date = {};
            if (startDate)
                whereClause.date.gte = new Date(startDate);
            if (endDate)
                whereClause.date.lte = new Date(endDate);
        }
        const transactions = await db_1.prisma.transaction.findMany({
            where: whereClause,
            include: { category: true },
            orderBy: { date: 'desc' }
        });
        const formatted = transactions.map(t => ({
            id: t.id,
            amount: t.amount,
            transaction_date: t.date.toISOString(),
            description: t.description,
            type: t.type.toLowerCase(),
            category_id: t.categoryId,
            category_name: t.category?.name ?? null,
            category_icon: t.category?.icon ?? null,
            category_color: t.category?.color ?? null,
        }));
        res.json(formatted);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch transactions' });
    }
};
exports.getTransactions = getTransactions;
const createTransaction = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const { categoryId, amount, transactionDate, description, type } = req.body;
        const newTransaction = await db_1.prisma.transaction.create({
            data: {
                userId,
                categoryId,
                amount: Number(amount),
                date: new Date(transactionDate),
                description,
                type: type.toUpperCase()
            },
            include: { category: true }
        });
        res.status(201).json(newTransaction);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to create transaction' });
    }
};
exports.createTransaction = createTransaction;
const updateTransaction = async (req, res) => {
    try {
        const { id } = req.params;
        const { categoryId, amount, transactionDate, description, type } = req.body;
        const updated = await db_1.prisma.transaction.update({
            where: { id: id },
            data: {
                ...(categoryId && { categoryId }),
                ...(amount && { amount: Number(amount) }),
                ...(transactionDate && { date: new Date(transactionDate) }),
                ...(description !== undefined && { description }),
                ...(type && { type: type.toUpperCase() })
            },
            include: { category: true }
        });
        res.json(updated);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to update transaction' });
    }
};
exports.updateTransaction = updateTransaction;
const deleteTransaction = async (req, res) => {
    try {
        const { id } = req.params;
        await db_1.prisma.transaction.delete({ where: { id: id } });
        res.json({ message: 'Transaction deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to delete transaction' });
    }
};
exports.deleteTransaction = deleteTransaction;
const analyzeTransactions = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const { transactionIds } = req.body;
        // Fallback stub for "AI Spending Analyzer"
        const analysis = {
            insight: `Analyzed ${transactionIds?.length || 0} transactions using AI logic. (Placeholder for real Gemini integration)`,
            highlight: 'Analysis Complete',
        };
        res.json(analysis);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to analyze transactions' });
    }
};
exports.analyzeTransactions = analyzeTransactions;
