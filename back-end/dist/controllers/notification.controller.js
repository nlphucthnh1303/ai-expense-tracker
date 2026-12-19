"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createNotification = exports.markAllAsRead = exports.markAsRead = exports.getUnreadCount = exports.getNotifications = void 0;
const db_1 = require("../db");
const client_1 = require("../generated/prisma/client");
const getNotifications = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const skip = (page - 1) * limit;
        const [notifications, total] = await Promise.all([
            db_1.prisma.notification.findMany({
                where: { userId },
                orderBy: { createdAt: 'desc' },
                skip,
                take: limit,
            }),
            db_1.prisma.notification.count({ where: { userId } })
        ]);
        res.json({
            data: notifications,
            meta: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch notifications' });
    }
};
exports.getNotifications = getNotifications;
const getUnreadCount = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const count = await db_1.prisma.notification.count({
            where: { userId, isRead: false }
        });
        res.json({ count });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to fetch unread count' });
    }
};
exports.getUnreadCount = getUnreadCount;
const markAsRead = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        const notification = await db_1.prisma.notification.findFirst({
            where: { id: id, userId }
        });
        if (!notification) {
            res.status(404).json({ error: 'Notification not found' });
            return;
        }
        const updated = await db_1.prisma.notification.update({
            where: { id: id },
            data: { isRead: true }
        });
        res.json(updated);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to mark as read' });
    }
};
exports.markAsRead = markAsRead;
const markAllAsRead = async (req, res) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            res.status(401).json({ error: 'Unauthorized' });
            return;
        }
        await db_1.prisma.notification.updateMany({
            where: { userId, isRead: false },
            data: { isRead: true }
        });
        res.json({ message: 'All notifications marked as read' });
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to mark all as read' });
    }
};
exports.markAllAsRead = markAllAsRead;
const createNotification = async (req, res) => {
    try {
        const { userId, message, type, link } = req.body;
        if (!userId || !message) {
            res.status(400).json({ error: 'userId and message are required' });
            return;
        }
        const notification = await db_1.prisma.notification.create({
            data: {
                userId,
                message,
                type: type?.toUpperCase() || client_1.NotificationType.INFO,
                link
            }
        });
        res.status(201).json(notification);
    }
    catch (error) {
        res.status(500).json({ error: 'Failed to create notification' });
    }
};
exports.createNotification = createNotification;
