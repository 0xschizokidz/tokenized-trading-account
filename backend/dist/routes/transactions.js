"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
const prisma = new client_1.PrismaClient();
router.get('/', async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: { message: 'User not authenticated' }
            });
        }
        const { page = '1', limit = '20', type, status } = req.query;
        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const skip = (pageNum - 1) * limitNum;
        const where = {
            userId: req.user.id
        };
        if (type) {
            where.type = type;
        }
        if (status) {
            where.status = status;
        }
        const [transactions, total] = await Promise.all([
            prisma.transaction.findMany({
                where,
                orderBy: { timestamp: 'desc' },
                skip,
                take: limitNum,
                include: {
                    events: {
                        select: {
                            id: true,
                            eventName: true,
                            data: true,
                            timestamp: true
                        }
                    }
                }
            }),
            prisma.transaction.count({ where })
        ]);
        res.json({
            success: true,
            data: {
                transactions,
                pagination: {
                    page: pageNum,
                    limit: limitNum,
                    total,
                    pages: Math.ceil(total / limitNum)
                }
            }
        });
    }
    catch (error) {
        return next(error);
    }
});
router.get('/:hash', async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: { message: 'User not authenticated' }
            });
        }
        const { hash } = req.params;
        const transaction = await prisma.transaction.findFirst({
            where: {
                hash,
                userId: req.user.id
            },
            include: {
                events: {
                    orderBy: { logIndex: 'asc' },
                    select: {
                        id: true,
                        eventName: true,
                        eventSignature: true,
                        data: true,
                        topics: true,
                        logIndex: true,
                        timestamp: true
                    }
                }
            }
        });
        if (!transaction) {
            return res.status(404).json({
                success: false,
                error: { message: 'Transaction not found' }
            });
        }
        res.json({
            success: true,
            data: { transaction }
        });
    }
    catch (error) {
        return next(error);
    }
});
router.get('/summary/stats', async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: { message: 'User not authenticated' }
            });
        }
        const { period = '30d' } = req.query;
        let startDate;
        const now = new Date();
        switch (period) {
            case '7d':
                startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                break;
            case '30d':
                startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                break;
            case '90d':
                startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
                break;
            default:
                startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        }
        const [totalTransactions, successfulTransactions, failedTransactions, typeStats] = await Promise.all([
            prisma.transaction.count({
                where: {
                    userId: req.user.id,
                    timestamp: { gte: startDate }
                }
            }),
            prisma.transaction.count({
                where: {
                    userId: req.user.id,
                    status: 'SUCCESS',
                    timestamp: { gte: startDate }
                }
            }),
            prisma.transaction.count({
                where: {
                    userId: req.user.id,
                    status: { in: ['FAILED', 'REVERTED'] },
                    timestamp: { gte: startDate }
                }
            }),
            prisma.transaction.groupBy({
                by: ['type'],
                where: {
                    userId: req.user.id,
                    timestamp: { gte: startDate }
                },
                _count: { type: true }
            })
        ]);
        res.json({
            success: true,
            data: {
                summary: {
                    period,
                    totalTransactions,
                    successfulTransactions,
                    failedTransactions,
                    successRate: totalTransactions > 0 ? (successfulTransactions / totalTransactions) * 100 : 0,
                    typeBreakdown: typeStats.reduce((acc, stat) => {
                        acc[stat.type] = stat._count.type;
                        return acc;
                    }, {})
                }
            }
        });
    }
    catch (error) {
        return next(error);
    }
});
exports.default = router;
//# sourceMappingURL=transactions.js.map