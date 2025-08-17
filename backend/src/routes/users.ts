import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// GET /api/users/profile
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
  } catch (error) {
    return next(error);
  }
});

// PUT /api/users/profile
router.put('/profile', async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { message: 'User not authenticated' }
      });
    }

    const { email, username } = req.body;
    const updateData: any = {};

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
  } catch (error) {
      return next(error);
    }
  });

// GET /api/users/stats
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
          totalStaked: '0' // TODO: Calculate from transaction events
        }
      }
    });
  } catch (error) {
    return next(error);
  }
});

export default router;