"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.searchUsers = void 0;
const db_1 = require("../../db");
const searchUsers = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const q = String(req.query.q || '').trim();
        if (!q) {
            res.json({ users: [] });
            return;
        }
        const users = await db_1.prisma.user.findMany({
            where: {
                OR: [
                    { name: { contains: q, mode: 'insensitive' } },
                    { email: { contains: q, mode: 'insensitive' } }
                ]
            },
            select: {
                id: true,
                name: true,
                email: true
            },
            take: 10
        });
        const formatted = users.map(u => ({
            id: u.id,
            name: u.name || 'User',
            email: u.email,
            avatar_url: null
        }));
        res.json({ users: formatted });
    }
    catch (error) {
        console.error('Error searching users:', error);
        res.status(500).json({ error: 'Failed to search users' });
    }
};
exports.searchUsers = searchUsers;
