import { Request, Response } from 'express';
import { prisma } from '../db';
import { InsightType } from '../generated/prisma/client';
import { AuthRequest } from '../middleware/auth.middleware';

// Basic mock data for generating insights
const MOCK_GENERATORS: Record<string, any> = {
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

export const getInsights = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { type } = req.query;
    
    const insights = await prisma.aiInsight.findMany({
      where: {
        userId,
        ...(type && { type: (type as string).toUpperCase() as InsightType })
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
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch AI Insights' });
  }
};

export const generateInsight = async (req: AuthRequest, res: Response): Promise<void> => {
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
    
    const newInsight = await prisma.aiInsight.create({
      data: {
        userId,
        type: (type as string).toUpperCase() as InsightType,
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
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to save AI insight' });
  }
};

export const deleteInsight = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { id } = req.params;
    await prisma.aiInsight.delete({ where: { id: id as string, userId } });
    res.json({ message: 'Insight deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete insight' });
  }
};
