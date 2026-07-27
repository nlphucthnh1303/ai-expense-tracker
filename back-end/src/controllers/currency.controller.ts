import { Request, Response } from 'express';
import { prisma } from '../db';

const DEFAULT_RATES: Record<string, number> = {
    VND: 1,
    USD: 0.00004,
    EUR: 0.000037,
    GBP: 0.00003125,
    JPY: 0.00625,
    CNY: 0.000294,
    KRW: 0.0555,
    SGD: 0.000054,
    THB: 0.001428,
    AUD: 0.0000606,
    CAD: 0.0000555,
};

export class CurrencyController {
    /**
     * Lấy danh sách tất cả currency đang active kèm tỷ giá
     * GET /api/currencies
     */
    static async getCurrencies(req: Request, res: Response) {
        try {
            const currencies = await prisma.currency.findMany({
                where: { isActive: true },
                include: {
                    fromExchangeRates: {
                        orderBy: { effectiveDate: 'desc' },
                        take: 1
                    }
                },
                orderBy: [
                    { isBase: 'desc' },
                    { code: 'asc' }
                ]
            });

            const result = currencies.map((c) => {
                let rate = c.isBase ? 1 : DEFAULT_RATES[c.code] || 1;
                if (c.fromExchangeRates && c.fromExchangeRates.length > 0) {
                    rate = c.fromExchangeRates[0].rate;
                }
                const { fromExchangeRates, ...rest } = c as any;
                return {
                    ...rest,
                    exchangeRate: rate
                };
            });

            res.status(200).json(result);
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
