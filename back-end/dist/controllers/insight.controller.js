"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteInsight = exports.generateInsight = exports.getInsights = void 0;
const db_1 = require("../db");
// Basic mock data for generating insights
const MOCK_GENERATORS = {
    monthly_summary: {
        summary: 'This month is shaping up well — income is steady, expenses are down, and your savings rate sits at a healthy level. (Mock AI Data)',
        highlights: ['Savings rate is well above the 20% benchmark', 'Food & Dining is on pace'],
        concerns: ['Shopping has exceeded its limit', 'Subscription creep'],
        recommendations: [
            { title: 'Freeze Shopping for two weeks', detail: 'Pause non-essential purchases to recover overage.' },
            { title: 'Transfer surplus to savings', detail: 'Set up an automatic transfer.' }
        ],
        topSpendingCategory: 'Rent',
        estimatedMonthlySavings: 240,
        healthScore: 78,
    },
    savings_tips: {
        overallTip: 'Your top leak categories are dining and subscriptions. (Mock AI Data)',
        tips: [
            { category: 'Food & Dining', title: 'Brew coffee at home', detail: 'Saves $40/mo.', estimatedSavings: 40 },
            { category: 'Entertainment', title: 'Drop a streaming service', detail: 'Saves $16/mo.', estimatedSavings: 16 }
        ]
    }
};
const getInsights = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const { type } = req.query;
        const insights = await db_1.prisma.aiInsight.findMany({
            where: {
                userId,
                ...(type && { type: type.toUpperCase() })
            },
            orderBy: { createdAt: 'desc' }
        });
        const formatted = insights.map(i => ({
            id: i.id,
            insight_type: i.type.toLowerCase(),
            content_json: i.data,
            created_at: i.createdAt.toISOString()
        }));
        res.json(formatted);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch AI Insights' });
    }
};
exports.getInsights = getInsights;
const generateInsight = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const { type, month, year } = req.body;
        // In reality, this endpoint might trigger logic to call Gemini API,
        // and store the result. Here we assume the frontend sends the type,
        // and we generate the mock insight using simple logic.
        const generatedData = MOCK_GENERATORS[type] || MOCK_GENERATORS.monthly_summary;
        const newInsight = await db_1.prisma.aiInsight.create({
            data: {
                userId,
                type: type.toUpperCase(),
                data: generatedData,
                month: month ? Number(month) : null,
                year: year ? Number(year) : null
            }
        });
        res.status(201).json({
            id: newInsight.id,
            insight_type: newInsight.type.toLowerCase(),
            content_json: newInsight.data,
            created_at: newInsight.createdAt.toISOString()
        });
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to save AI insight' });
    }
};
exports.generateInsight = generateInsight;
const deleteInsight = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const { id } = req.params;
        await db_1.prisma.aiInsight.delete({ where: { id: id, userId } });
        res.json({ message: 'Insight deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to delete insight' });
    }
};
exports.deleteInsight = deleteInsight;
