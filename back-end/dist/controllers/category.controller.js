"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteCategory = exports.updateCategory = exports.createCategory = exports.getCategories = void 0;
const db_1 = require("../db");
const getCategories = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const categories = await db_1.prisma.category.findMany({
            where: {
                OR: [
                    { isDefault: true },
                    { userId: userId }
                ]
            }
        });
        const formatted = categories.map(c => ({
            id: c.id,
            name: c.name,
            type: c.type.toLowerCase(),
            icon: c.icon,
            color: c.color,
            is_default: c.isDefault,
            userId: c.userId
        }));
        res.json(formatted);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch categories' });
    }
};
exports.getCategories = getCategories;
const createCategory = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const { name, type, icon, color } = req.body;
        const newCategory = await db_1.prisma.category.create({
            data: {
                name,
                type: type.toUpperCase(),
                icon,
                color,
                userId,
                isDefault: false
            }
        });
        res.status(201).json({
            id: newCategory.id,
            name: newCategory.name,
            type: newCategory.type.toLowerCase(),
            icon: newCategory.icon,
            color: newCategory.color,
            is_default: newCategory.isDefault,
            userId: newCategory.userId
        });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to create category' });
    }
};
exports.createCategory = createCategory;
const updateCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, icon, color } = req.body;
        const updated = await db_1.prisma.category.update({
            where: { id: id },
            data: { name, icon, color }
        });
        res.json({
            id: updated.id,
            name: updated.name,
            type: updated.type.toLowerCase(),
            icon: updated.icon,
            color: updated.color,
            is_default: updated.isDefault,
            userId: updated.userId
        });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to update category' });
    }
};
exports.updateCategory = updateCategory;
const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;
        await db_1.prisma.category.delete({ where: { id: id } });
        res.json({ message: 'Category deleted successfully' });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to delete category' });
    }
};
exports.deleteCategory = deleteCategory;
