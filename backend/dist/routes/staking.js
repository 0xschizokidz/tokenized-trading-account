"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
const prisma = new client_1.PrismaClient();
router.get('/stakes', async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: { message: 'User not authenticated' }
            });
        }
        const { page = '1', limit = '20', active } = req.query;
        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const skip = (pageNum - 1) * limitNum;
        const where = {
            userId: req.user.id
        };
        if (active !== undefined) {
            where.isActive = active === 'true';
        }
        const [stakes, total] = await Promise.all([
            prisma.stake.findMany({
                where,
                orderBy: { createdAt: 'desc' },
                skip,
                take: limitNum
            }),
            prisma.stake.count({ where })
        ]);
        res.json({
            success: true,
            data: {
                stakes,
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
router.get('/stakes/:id', async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: { message: 'User not authenticated' }
            });
        }
        const { id } = req.params;
        const stake = await prisma.stake.findFirst({
            where: {
                id,
                userId: req.user.id
            }
        });
        if (!stake) {
            return res.status(404).json({
                success: false,
                error: { message: 'Stake not found' }
            });
        }
        res.json({
            success: true,
            data: { stake }
        });
    }
    catch (error) {
        return next(error);
    }
});
router.get('/summary', async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: { message: 'User not authenticated' }
            });
        }
        const [activeStakes, totalStaked, totalRewards, averageLockPeriod] = await Promise.all([
            prisma.stake.count({
                where: {
                    userId: req.user.id,
                    isActive: true
                }
            }),
            prisma.stake.aggregate({
                where: {
                    userId: req.user.id,
                    isActive: true
                },
                _sum: { lockPeriod: true }
            }),
            prisma.stake.aggregate({
                where: {
                    userId: req.user.id
                },
                _sum: { lockPeriod: true }
            }),
            prisma.stake.aggregate({
                where: {
                    userId: req.user.id,
                    isActive: true
                },
                _avg: { lockPeriod: true }
            })
        ]);
        const sevenDaysFromNow = new Date();
        sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);
        const stakesExpiringSoon = await prisma.stake.count({
            where: {
                userId: req.user.id,
                isActive: true,
                endTime: {
                    lte: sevenDaysFromNow
                }
            }
        });
        res.json({
            success: true,
            data: {
                summary: {
                    activeStakes,
                    totalStaked: '0',
                    totalRewards: '0',
                    averageLockPeriod: Math.round(averageLockPeriod._avg.lockPeriod || 0),
                    stakesExpiringSoon
                }
            }
        });
    }
    catch (error) {
        return next(error);
    }
});
router.get('/rewards/history', async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: { message: 'User not authenticated' }
            });
        }
        const { page = '1', limit = '20' } = req.query;
        const pageNum = parseInt(page);
        const limitNum = parseInt(limit);
        const skip = (pageNum - 1) * limitNum;
        const [rewardTransactions, total] = await Promise.all([
            prisma.transaction.findMany({
                where: {
                    userId: req.user.id,
                    type: 'REWARD_CLAIM'
                },
                orderBy: { timestamp: 'desc' },
                skip,
                take: limitNum,
                include: {
                    events: {
                        select: {
                            eventName: true,
                            data: true
                        }
                    }
                }
            }),
            prisma.transaction.count({
                where: {
                    userId: req.user.id,
                    type: 'REWARD_CLAIM'
                }
            })
        ]);
        res.json({
            success: true,
            data: {
                rewardHistory: rewardTransactions,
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
exports.default = router;
//# sourceMappingURL=staking.js.map