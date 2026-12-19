"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PreferenceController = void 0;
const db_1 = require("../db");
class PreferenceController {
    /**
     * GET /api/user/preferences
     * Get user's current preferences (including currency)
     */
    static async getPreferences(req, res) {
        try {
            const userId = req.user.userId;
            let preference = await db_1.prisma.userPreference.findUnique({
                where: { userId },
                include: { preferredCurrency: true },
            });
            // If no preference yet, return default (VND base currency)
            if (!preference) {
                const baseCurrency = await db_1.prisma.currency.findFirst({
                    where: { isBase: true, isActive: true },
                });
                if (!baseCurrency) {
                    res.status(404).json({ message: 'Base currency not configured' });
                    return;
                }
                // Auto-create a default preference for the user
                preference = await db_1.prisma.userPreference.create({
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
        }
        catch (error) {
            console.error('Error fetching preferences:', error);
            res.status(500).json({ message: 'Internal server error' });
        }
    }
    /**
     * PATCH /api/user/preferences/currency
     * Update user's preferred currency
     */
    static async updateCurrencyPreference(req, res) {
        try {
            const userId = req.user.userId;
            const { preferredCurrencyId, autoConvert, showOriginal } = req.body;
            if (!preferredCurrencyId) {
                res.status(400).json({ message: 'preferredCurrencyId is required' });
                return;
            }
            // Validate the currency exists
            const currency = await db_1.prisma.currency.findUnique({
                where: { id: preferredCurrencyId },
            });
            if (!currency || !currency.isActive) {
                res.status(400).json({ message: 'Invalid or inactive currency' });
                return;
            }
            const preference = await db_1.prisma.userPreference.upsert({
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
        }
        catch (error) {
            console.error('Error updating currency preference:', error);
            res.status(500).json({ message: 'Internal server error' });
        }
    }
}
exports.PreferenceController = PreferenceController;
