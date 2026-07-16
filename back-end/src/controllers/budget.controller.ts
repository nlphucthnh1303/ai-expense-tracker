import { Request, Response } from 'express';
import { prisma } from '../db';
import { AuthRequest } from '../middleware/auth.middleware';
import { BudgetPeriod, CategoryType } from '../generated/prisma/client';

export const getBudgets = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    
    const budgets = await prisma.budget.findMany({
      where: { userId },
      include: { category: true }
    });
    
    // Calculate spent for each budget
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    
    // Start of the month
    const startOfMonth = new Date(currentYear, currentMonth, 1);
    
    const formattedBudgets = await Promise.all(
      budgets.map(async (b) => {
        // Find total expenses in this category for the current period
        const agg = await prisma.transaction.aggregate({
          _sum: {
            amount: true
          },
          where: {
            userId,
            categoryId: b.categoryId,
            type: CategoryType.EXPENSE,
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
      })
    );

    res.json(formattedBudgets);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch budgets' });
  }
};

export const createBudget = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { categoryId, amount, period } = req.body;
    
    const newBudget = await prisma.budget.create({
      data: {
        userId,
        categoryId,
        amount: Number(amount),
        period: (period as string).toUpperCase() as BudgetPeriod
      },
      include: { category: true }
    });
    
    res.status(201).json({
      id: newBudget.id,
      amount: newBudget.amount,
      period: newBudget.period.toLowerCase(),
      spent: 0,
      category_id: newBudget.categoryId,
      category_name: (newBudget as any).category.name,
      category_icon: (newBudget as any).category.icon,
      category_color: (newBudget as any).category.color,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create budget' });
  }
};

export const updateBudget = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { id } = req.params;
    const { amount, period } = req.body;
    
    const updated = await prisma.budget.update({
      where: { id: id as string },
      data: {
        ...(amount && { amount: Number(amount) }),
        ...(period && { period: (period as string).toUpperCase() as BudgetPeriod })
      },
      include: { category: true }
    });
    
    res.json({
      id: updated.id,
      amount: updated.amount,
      period: updated.period.toLowerCase(),
      category_id: updated.categoryId,
      category_name: (updated as any).category.name,
      category_icon: (updated as any).category.icon,
      category_color: (updated as any).category.color,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update budget' });
  }
};

export const deleteBudget = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await prisma.budget.delete({ where: { id: id as string } });
    res.json({ message: 'Budget deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete budget' });
  }
};

export const analyzeBudgets = async (req: AuthRequest, res: Response): Promise<void> => {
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
  } catch (error) {
    res.status(500).json({ error: 'Failed to analyze budgets' });
  }
};
