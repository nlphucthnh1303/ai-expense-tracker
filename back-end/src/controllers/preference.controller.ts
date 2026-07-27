import { Response } from 'express';
import { prisma } from '../db';
import { AuthRequest } from '../middleware/auth.middleware';

export class PreferenceController {
    /**
     * GET /api/user/preferences
     * Get user's current preferences (including currency)
     */
    static async getPreferences(req: AuthRequest, res: Response) {
        try {
            const userId = req.user!.userId;

            let preference = await prisma.userPreference.findUnique({
                where: { userId },
                include: { preferredCurrency: true },
            });

            // If no preference yet, return default (VND base currency)
            if (!preference) {
                const baseCurrency = await prisma.currency.findFirst({
                    where: { isBase: true, isActive: true },
                });
                if (!baseCurrency) {
                    res.status(404).json({ message: 'Base currency not configured' });
                    return;
                }
                // Auto-create a default preference for the user
                preference = await prisma.userPreference.create({
                    data: {
                        userId,
                        preferredCurrencyId: baseCurrency.id,
                        autoConvert: true,
                        showOriginal: false,
                    },
                    include: { preferredCurrency: true },
                });
            }

            res.status(200).json(preference);
        } catch (error: any) {
            console.error('Error fetching preferences:', error);
            res.status(500).json({ message: 'Internal server error' });
        }
    }

    /**
     * PATCH /api/user/preferences/currency
     * Update user's preferred currency
     */
    static async updateCurrencyPreference(req: AuthRequest, res: Response) {
        try {
            const userId = req.user!.userId;
            const { preferredCurrencyId, autoConvert, showOriginal } = req.body;

            if (!preferredCurrencyId) {
                res.status(400).json({ message: 'preferredCurrencyId is required' });
                return;
            }

            // Validate the currency exists
            const currency = await prisma.currency.findUnique({
                where: { id: preferredCurrencyId },
            });
            if (!currency || !currency.isActive) {
                res.status(400).json({ message: 'Invalid or inactive currency' });
                return;
            }

            const preference = await prisma.userPreference.upsert({
                where: { userId },
                update: {
                    preferredCurrencyId,
                    ...(autoConvert !== undefined && { autoConvert }),
                    ...(showOriginal !== undefined && { showOriginal }),
                },
                create: {
                    userId,
                    preferredCurrencyId,
                    autoConvert: autoConvert ?? true,
                    showOriginal: showOriginal ?? false,
                },
                include: { preferredCurrency: true },
            });

            res.status(200).json({ success: true, data: preference });
        } catch (error: any) {
            console.error('Error updating currency preference:', error);
            res.status(500).json({ message: 'Internal server error' });
        }
    }
}
