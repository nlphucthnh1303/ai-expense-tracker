import { CurrencyService } from '../services/currency.service';
import { Transaction } from '../generated/prisma/client';

export class CurrencyConverter {
    /**
     * Converts an array of transactions to a target currency.
     * Adds originalAmount, originalCurrencyId, and convertedAmount fields.
     */
    static async convertTransactionAmounts(
        transactions: Transaction[],
        targetCurrencyId: string
    ) {
        const converted = await Promise.all(
            transactions.map(async (t) => {
                // If it's already in the target currency
                if (t.currencyId === targetCurrencyId || !t.currencyId) {
                    return {
                        ...t,
                        originalAmount: t.amount,
                        originalCurrencyId: t.currencyId,
                        convertedAmount: t.amount,
                        amount: t.amount,
                        currencyId: targetCurrencyId
                    };
                }

                // Convert to target currency
                const convertedValue = await CurrencyService.convertCurrency(
                    Number(t.amount),
                    t.currencyId,
                    targetCurrencyId,
                    t.date // Use the transaction date for historical accuracy
                );

                return {
                    ...t,
                    originalAmount: t.amount,
                    originalCurrencyId: t.currencyId,
                    convertedAmount: convertedValue,
                    amount: convertedValue, // Also override amount for backward compatibility
                    currencyId: targetCurrencyId // And the currency ID
                };
            })
        );

        return converted;
    }
}
