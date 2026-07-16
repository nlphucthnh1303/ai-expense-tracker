import { Request, Response } from 'express';
import { prisma } from '../db';
import { CategoryType } from '../generated/prisma/client';
import { AuthRequest } from '../middleware/auth.middleware';

export const getTransactions = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const { type, startDate, endDate, categoryId } = req.query;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    
    // Base where clause
    const whereClause: any = { userId };
    
    if (type) {
      whereClause.type = (type as string).toUpperCase() as CategoryType;
    }
    if (categoryId) {
      whereClause.categoryId = categoryId;
    }
    
    if (startDate || endDate) {
      whereClause.date = {};
      if (startDate) whereClause.date.gte = new Date(startDate as string);
      if (endDate) whereClause.date.lte = new Date(endDate as string);
    }

    const transactions = await prisma.transaction.findMany({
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
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch transactions' });
  }
};

export const createTransaction = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    const { categoryId, amount, transactionDate, description, type } = req.body;
    
    const newTransaction = await prisma.transaction.create({
      data: {
        userId,
        categoryId,
        amount: Number(amount),
        date: new Date(transactionDate),
        description,
        type: (type as string).toUpperCase() as CategoryType
      },
      include: { category: true }
    });
    
    res.status(201).json(newTransaction);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create transaction' });
  }
};

export const updateTransaction = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { categoryId, amount, transactionDate, description, type } = req.body;
    
    const updated = await prisma.transaction.update({
      where: { id: id as string },
      data: {
        ...(categoryId && { categoryId }),
        ...(amount && { amount: Number(amount) }),
        ...(transactionDate && { date: new Date(transactionDate) }),
        ...(description !== undefined && { description }),
        ...(type && { type: (type as string).toUpperCase() as CategoryType })
      },
      include: { category: true }
    });
    
    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update transaction' });
  }
};

export const deleteTransaction = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    await prisma.transaction.delete({ where: { id: id as string } });
    res.json({ message: 'Transaction deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete transaction' });
  }
};

export const analyzeTransactions = async (req: AuthRequest, res: Response): Promise<void> => {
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
  } catch (error) {
    res.status(500).json({ error: 'Failed to analyze transactions' });
  }
};
