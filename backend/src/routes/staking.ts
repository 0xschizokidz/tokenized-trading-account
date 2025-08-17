import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// GET /api/staking/stakes
router.get('/stakes', async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { message: 'User not authenticated' }
      });
    }

    const { page = '1', limit = '20', active } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const where: any = {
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
  } catch (error) {
    return next(error);
  }
});

// GET /api/staking/stakes/:id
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
  } catch (error) {
    return next(error);
  }
});

// GET /api/staking/summary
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

    // Calculate stakes expiring soon (within 7 days)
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
          totalStaked: '0', // TODO: Calculate from string amounts
          totalRewards: '0', // TODO: Calculate from transaction events
          averageLockPeriod: Math.round(averageLockPeriod._avg.lockPeriod || 0),
          stakesExpiringSoon
        }
      }
    });
  } catch (error) {
    return next(error);
  }
});

// GET /api/staking/rewards/history
router.get('/rewards/history', async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { message: 'User not authenticated' }
      });
    }

    const { page = '1', limit = '20' } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    // Get reward claim transactions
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
  } catch (error) {
    return next(error);
  }
});

export default router;