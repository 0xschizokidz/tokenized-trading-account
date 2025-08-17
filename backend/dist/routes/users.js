"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const client_1 = require("@prisma/client");
const router = (0, express_1.Router)();
const prisma = new client_1.PrismaClient();
router.get('/profile', async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: { message: 'User not authenticated' }
            });
        }
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            select: {
                id: true,
                address: true,
                email: true,
                username: true,
                createdAt: true,
                updatedAt: true,
                isActive: true
            }
        });
        if (!user) {
            return res.status(404).json({
                success: false,
                error: { message: 'User not found' }
            });
        }
        res.json({
            success: true,
            data: { user }
        });
    }
    catch (error) {
        return next(error);
    }
});
router.put('/profile', async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: { message: 'User not authenticated' }
            });
        }
        const { email, username } = req.body;
        const updateData = {};
        if (email !== undefined) {
            updateData.email = email;
        }
        if (username !== undefined) {
            updateData.username = username;
        }
        const user = await prisma.user.update({
            where: { id: req.user.id },
            data: updateData,
            select: {
                id: true,
                address: true,
                email: true,
                username: true,
                createdAt: true,
                updatedAt: true,
                isActive: true
            }
        });
        res.json({
            success: true,
            data: { user }
        });
    }
    catch (error) {
        return next(error);
    }
});
router.get('/stats', async (req, res, next) => {
    try {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: { message: 'User not authenticated' }
            });
        }
        const [transactionCount, stakeCount, totalStaked] = await Promise.all([
            prisma.transaction.count({
                where: { userId: req.user.id }
            }),
            prisma.stake.count({
                where: { userId: req.user.id, isActive: true }
            }),
            prisma.stake.aggregate({
                where: { userId: req.user.id, isActive: true },
                _sum: { lockPeriod: true }
            })
        ]);
        res.json({
            success: true,
            data: {
                stats: {
                    transactionCount,
                    activeStakes: stakeCount,
                    totalStaked: '0'
                }
            }
        });
    }
    catch (error) {
        return next(error);
    }
});
exports.default = router;
//# sourceMappingURL=users.js.map