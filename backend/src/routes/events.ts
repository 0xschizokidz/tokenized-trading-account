import { Router } from 'express';
import { PrismaClient } from '@prisma/client';

const router = Router();
const prisma = new PrismaClient();

// GET /api/events
router.get('/', async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { message: 'User not authenticated' }
      });
    }

    const { page = '1', limit = '20', eventName, address, processed } = req.query;
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const where: any = {
      transaction: {
        userId: req.user.id
      }
    };

    if (eventName) {
      where.eventName = eventName;
    }

    if (address) {
      where.address = address;
    }

    if (processed !== undefined) {
      where.processed = processed === 'true';
    }

    const [events, total] = await Promise.all([
      prisma.blockchainEvent.findMany({
        where,
        orderBy: { timestamp: 'desc' },
        skip,
        take: limitNum,
        include: {
          transaction: {
            select: {
              hash: true,
              status: true,
              type: true
            }
          }
        }
      }),
      prisma.blockchainEvent.count({ where })
    ]);

    res.json({
      success: true,
      data: {
        events,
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

// GET /api/events/:id
router.get('/:id', async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { message: 'User not authenticated' }
      });
    }

    const { id } = req.params;

    const event = await prisma.blockchainEvent.findFirst({
      where: {
        id,
        transaction: {
          userId: req.user.id
        }
      },
      include: {
        transaction: {
          select: {
            hash: true,
            blockNumber: true,
            blockHash: true,
            status: true,
            type: true,
            timestamp: true
          }
        }
      }
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        error: { message: 'Event not found' }
      });
    }

    res.json({
      success: true,
      data: { event }
    });
  } catch (error) {
    return next(error);
  }
});

// GET /api/events/summary/stats
router.get('/summary/stats', async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { message: 'User not authenticated' }
      });
    }

    const { period = '30d' } = req.query;
    
    let startDate: Date;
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

    const [totalEvents, processedEvents, eventsByName, eventsByContract] = await Promise.all([
      prisma.blockchainEvent.count({
        where: {
          timestamp: { gte: startDate },
          transaction: {
            userId: req.user.id
          }
        }
      }),
      prisma.blockchainEvent.count({
        where: {
          processed: true,
          timestamp: { gte: startDate },
          transaction: {
            userId: req.user.id
          }
        }
      }),
      prisma.blockchainEvent.groupBy({
        by: ['eventName'],
        where: {
          timestamp: { gte: startDate },
          transaction: {
            userId: req.user.id
          }
        },
        _count: { eventName: true }
      }),
      prisma.blockchainEvent.groupBy({
        by: ['address'],
        where: {
          timestamp: { gte: startDate },
          transaction: {
            userId: req.user.id
          }
        },
        _count: { address: true }
      })
    ]);

    res.json({
      success: true,
      data: {
        summary: {
          period,
          totalEvents,
          processedEvents,
          unprocessedEvents: totalEvents - processedEvents,
          processingRate: totalEvents > 0 ? (processedEvents / totalEvents) * 100 : 0,
          eventsByName: eventsByName.reduce((acc: Record<string, number>, stat: any) => {
            acc[stat.eventName] = stat._count.eventName;
            return acc;
          }, {} as Record<string, number>),
          eventsByContract: eventsByContract.reduce((acc: Record<string, number>, stat: any) => {
            acc[stat.address] = stat._count.address;
            return acc;
          }, {} as Record<string, number>)
        }
      }
    });
  } catch (error) {
    return next(error);
  }
});

export default router;