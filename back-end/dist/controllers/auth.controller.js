"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMe = exports.login = exports.register = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const db_1 = require("../db");
const getJwtSecret = () => {
    const secret = process.env.JWT_SECRET;
    if (secret)
        return secret;
    if (process.env.NODE_ENV !== 'production') {
        return 'development-only-change-before-production';
    }
    throw new Error('JWT_SECRET must be configured in production.');
};
const DEFAULT_CATEGORIES = [
    { name: 'Salary', type: 'INCOME', icon: 'DollarSign', color: '#10B981', isDefault: true },
    { name: 'Freelance', type: 'INCOME', icon: 'Briefcase', color: '#3B82F6', isDefault: true },
    { name: 'Investments', type: 'INCOME', icon: 'TrendingUp', color: '#8B5CF6', isDefault: true },
    { name: 'Gifts', type: 'INCOME', icon: 'Gift', color: '#F59E0B', isDefault: true },
    { name: 'Other Income', type: 'INCOME', icon: 'PlusCircle', color: '#6B7280', isDefault: true },
    { name: 'Housing', type: 'EXPENSE', icon: 'Home', color: '#EF4444', isDefault: true },
    { name: 'Food', type: 'EXPENSE', icon: 'Coffee', color: '#F97316', isDefault: true },
    { name: 'Transportation', type: 'EXPENSE', icon: 'Navigation', color: '#EAB308', isDefault: true },
    { name: 'Utilities', type: 'EXPENSE', icon: 'Zap', color: '#06B6D4', isDefault: true },
    { name: 'Shopping', type: 'EXPENSE', icon: 'ShoppingBag', color: '#EC4899', isDefault: true },
    { name: 'Entertainment', type: 'EXPENSE', icon: 'Film', color: '#8B5CF6', isDefault: true },
    { name: 'Health', type: 'EXPENSE', icon: 'Activity', color: '#14B8A6', isDefault: true },
    { name: 'Education', type: 'EXPENSE', icon: 'Book', color: '#3B82F6', isDefault: true },
    { name: 'Personal Care', type: 'EXPENSE', icon: 'Heart', color: '#F43F5E', isDefault: true },
    { name: 'Travel', type: 'EXPENSE', icon: 'Map', color: '#0EA5E9', isDefault: true },
    { name: 'Debt Payments', type: 'EXPENSE', icon: 'CreditCard', color: '#64748B', isDefault: true },
    { name: 'Other Expense', type: 'EXPENSE', icon: 'MinusCircle', color: '#9CA3AF', isDefault: true },
];
const register = async (req, res) => {
    try {
        const { email, password, name } = req.body;
        if (!email || !password) {
            res.status(400).json({ error: 'Email and password are required' });
            return;
        }
        const existingUser = await db_1.prisma.user.findUnique({ where: { email } });
        if (existingUser) {
            res.status(400).json({ error: 'User already exists' });
            return;
        }
        const passwordHash = await bcrypt_1.default.hash(password, 10);
        const user = await db_1.prisma.user.create({
            data: { email, passwordHash, name },
        });
        const categoriesToCreate = DEFAULT_CATEGORIES.map(cat => ({
            ...cat,
            type: cat.type,
            userId: user.id
        }));
        await db_1.prisma.category.createMany({
            data: categoriesToCreate,
        });
        const token = jsonwebtoken_1.default.sign({ userId: user.id }, getJwtSecret(), { expiresIn: '7d' });
        res.status(201).json({ user: { id: user.id, email: user.email, name: user.name }, token });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to register' });
    }
};
exports.register = register;
const login = async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            res.status(400).json({ error: 'Email and password are required' });
            return;
        }
        const user = await db_1.prisma.user.findUnique({ where: { email } });
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        const isValid = await bcrypt_1.default.compare(password, user.passwordHash);
        if (!isValid) {
            res.status(401).json({ error: 'Invalid password' });
            return;
        }
        const token = jsonwebtoken_1.default.sign({ userId: user.id }, getJwtSecret(), { expiresIn: '7d' });
        res.json({ user: { id: user.id, email: user.email, name: user.name }, token });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to login' });
    }
};
exports.login = login;
const getMe = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const user = await db_1.prisma.user.findUnique({ where: { id: userId } });
        if (!user) {
            res.status(404).json({ error: 'User not found' });
            return;
        }
        res.json({ id: user.id, email: user.email, name: user.name });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to get user' });
    }
};
exports.getMe = getMe;
