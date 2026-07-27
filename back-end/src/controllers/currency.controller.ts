import { Request, Response } from 'express';
import { prisma } from '../db';

export class CurrencyController {
    /**
     * Lấy danh sách tất cả currency đang active
     * GET /api/currencies
     */
    static async getCurrencies(req: Request, res: Response) {
        try {
            const currencies = await prisma.currency.findMany({
                where: { isActive: true },
                orderBy: [
                    { isBase: 'desc' },
                    { code: 'asc' }
                ]
            });
            res.status(200).json(currencies);
        } catch (error: any) {
            console.error('Error fetching currencies:', error);
            res.status(500).json({ message: 'Internal server error' });
        }
    }

    /**
     * Lấy currency mặc định (VND)
     * GET /api/currencies/base
     */
    static async getBaseCurrency(req: Request, res: Response) {
        try {
            const baseCurrency = await prisma.currency.findFirst({
                where: { isBase: true, isActive: true }
            });
            if (!baseCurrency) {
                 res.status(404).json({ message: 'Base currency not found' });
                 return;
            }
            res.status(200).json(baseCurrency);
        } catch (error: any) {
            console.error('Error fetching base currency:', error);
            res.status(500).json({ message: 'Internal server error' });
        }
    }
}
