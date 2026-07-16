"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getCategoryBreakdown = exports.getMonthlyTrend = exports.getSummary = void 0;
const db_1 = require("../db");
const client_1 = require("../generated/prisma/client");
const getSummary = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const now = new Date();
        const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const allTxns = await db_1.prisma.transaction.aggregate({
            _sum: { amount: true },
            where: { userId, type: client_1.CategoryType.INCOME }
        });
        const totalIncome = allTxns._sum.amount || 0;
        const allExp = await db_1.prisma.transaction.aggregate({
            _sum: { amount: true },
            where: { userId, type: client_1.CategoryType.EXPENSE }
        });
        const totalExpense = allExp._sum.amount || 0;
        const balance = totalIncome - totalExpense;
        const curInc = await db_1.prisma.transaction.aggregate({
            _sum: { amount: true },
            where: { userId, type: client_1.CategoryType.INCOME, date: { gte: currentMonthStart } }
        });
        const incomeThisMonth = curInc._sum.amount || 0;
        const curExp = await db_1.prisma.transaction.aggregate({
            _sum: { amount: true },
            where: { userId, type: client_1.CategoryType.EXPENSE, date: { gte: currentMonthStart } }
        });
        const expenseThisMonth = curExp._sum.amount || 0;
        const lastInc = await db_1.prisma.transaction.aggregate({
            _sum: { amount: true },
            where: { userId, type: client_1.CategoryType.INCOME, date: { gte: lastMonthStart, lt: currentMonthStart } }
        });
        const incomeLastMonth = lastInc._sum.amount || 0;
        const lastExp = await db_1.prisma.transaction.aggregate({
            _sum: { amount: true },
            where: { userId, type: client_1.CategoryType.EXPENSE, date: { gte: lastMonthStart, lt: currentMonthStart } }
        });
        const expenseLastMonth = lastExp._sum.amount || 0;
        const incomeDelta = incomeLastMonth > 0 ? ((incomeThisMonth - incomeLastMonth) / incomeLastMonth) * 100 : 0;
        const expenseDelta = expenseLastMonth > 0 ? ((expenseThisMonth - expenseLastMonth) / expenseLastMonth) * 100 : 0;
        const savingsRate = incomeThisMonth > 0 ? Math.max(0, ((incomeThisMonth - expenseThisMonth) / incomeThisMonth) * 100) : 0;
        res.json({
            balance,
            incomeThisMonth,
            expenseThisMonth,
            incomeDelta,
            expenseDelta,
            savingsRate
        });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch summary' });
    }
};
exports.getSummary = getSummary;
const getMonthlyTrend = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const now = new Date();
        const trend = [];
        for (let i = 5; i >= 0; i--) {
            const dStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const dEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
            const inc = await db_1.prisma.transaction.aggregate({
                _sum: { amount: true },
                where: { userId, type: client_1.CategoryType.INCOME, date: { gte: dStart, lt: dEnd } }
            });
            const exp = await db_1.prisma.transaction.aggregate({
                _sum: { amount: true },
                where: { userId, type: client_1.CategoryType.EXPENSE, date: { gte: dStart, lt: dEnd } }
            });
            trend.push({
                month: `${dStart.getFullYear()}-${String(dStart.getMonth() + 1).padStart(2, '0')}`,
                income: inc._sum.amount || 0,
                expense: exp._sum.amount || 0
            });
        }
        res.json(trend);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch monthly trend' });
    }
};
exports.getMonthlyTrend = getMonthlyTrend;
const getCategoryBreakdown = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const now = new Date();
        const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
        const categories = await db_1.prisma.category.findMany({
            where: { type: client_1.CategoryType.EXPENSE, OR: [{ userId }, { isDefault: true }] }
        });
        const breakdown = [];
        for (const cat of categories) {
            const agg = await db_1.prisma.transaction.aggregate({
                _count: { id: true },
                _sum: { amount: true },
                where: { userId, categoryId: cat.id, date: { gte: currentMonthStart } }
            });
            if (agg._sum.amount && agg._sum.amount > 0) {
                breakdown.push({
                    category_id: cat.id,
                    category_name: cat.name,
                    category_icon: cat.icon,
                    category_color: cat.color,
                    total: agg._sum.amount,
                    transaction_count: agg._count.id
                });
            }
        }
        breakdown.sort((a, b) => b.total - a.total);
        res.json(breakdown);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch category breakdown' });
    }
};
exports.getCategoryBreakdown = getCategoryBreakdown;
