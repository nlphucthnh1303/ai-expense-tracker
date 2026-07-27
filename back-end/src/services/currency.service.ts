import { prisma } from '../db';
import { ExchangeRate, Transaction, Currency } from '../generated/prisma/client';

// Simple memory cache
const rateCache = new Map<string, { rate: number, expires: number }>();
const CACHE_TTL = 1000 * 60 * 60; // 1 hour

export class CurrencyService {
    /**
     * Converts an amount from one currency to another using the latest exchange rate.
     */
    static async convertCurrency(
        amount: number,
        fromCurrencyId: string,
        toCurrencyId: string,
        date?: Date
    ): Promise<number> {
        if (fromCurrencyId === toCurrencyId) return amount;

        const rate = await this.getCurrentRate(fromCurrencyId, toCurrencyId, date);
        return amount * rate;
    }

    /**
     * Formats currency amount based on the currency code
     */
    static formatCurrency(
        amount: number,
        currencyCode: string,
        locale: string = 'vi-VN'
    ): string {
        const formatter = new Intl.NumberFormat(locale, {
            style: 'currency',
            currency: currencyCode,
            maximumFractionDigits: currencyCode === 'VND' || currencyCode === 'JPY' ? 0 : 2
        });
        return formatter.format(amount);
    }

    /**
     * Gets the latest exchange rate between two currencies.
     */
    static async getCurrentRate(
        fromCurrencyId: string,
        toCurrencyId: string,
        date?: Date
    ): Promise<number> {
        if (fromCurrencyId === toCurrencyId) return 1;

        const effectiveDate = date || new Date();
        const dateKey = effectiveDate.toISOString().split('T')[0];
        const cacheKey = `${fromCurrencyId}_${toCurrencyId}_${dateKey}`;

        // 1. Check Memory Cache first
        if (rateCache.has(cacheKey)) {
            const cached = rateCache.get(cacheKey)!;
            if (cached.expires > Date.now()) {
                return cached.rate;
            } else {
                rateCache.delete(cacheKey);
            }
        }

        // 2. Load from DB
        const rateRecord = await prisma.exchangeRate.findFirst({
            where: {
                fromCurrencyId,
                toCurrencyId,
                effectiveDate: { lte: effectiveDate }
            },
            orderBy: { effectiveDate: 'desc' }
        });

        if (rateRecord) {
            rateCache.set(cacheKey, { rate: rateRecord.rate, expires: Date.now() + CACHE_TTL });
            return rateRecord.rate;
        }

        // 3. Try reverse conversion
        const reverseRateRecord = await prisma.exchangeRate.findFirst({
            where: {
                fromCurrencyId: toCurrencyId,
                toCurrencyId: fromCurrencyId,
                effectiveDate: { lte: effectiveDate }
            },
            orderBy: { effectiveDate: 'desc' }
        });

        if (reverseRateRecord) {
            const rate = 1 / reverseRateRecord.rate;
            rateCache.set(cacheKey, { rate, expires: Date.now() + CACHE_TTL });
            return rate;
        }

        // 4. Fallback to 1
        console.warn(`No exchange rate found from ${fromCurrencyId} to ${toCurrencyId}`);
        return 1;
    }
}
