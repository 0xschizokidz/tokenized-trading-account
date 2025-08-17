import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { ethers } from 'ethers';

const router = Router();
const prisma = new PrismaClient();

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const { address, signature, message } = req.body;

    if (!address || !signature || !message) {
      return res.status(400).json({
        success: false,
        error: { message: 'Address, signature, and message are required' }
      });
    }

    // Verify the signature
    try {
      const recoveredAddress = ethers.verifyMessage(message, signature);
      
      if (recoveredAddress.toLowerCase() !== address.toLowerCase()) {
        return res.status(401).json({
          success: false,
          error: { message: 'Invalid signature' }
        });
      }
    } catch (error) {
      return res.status(401).json({
        success: false,
        error: { message: 'Invalid signature format' }
      });
    }

    // Find or create user
    let user = await prisma.user.findUnique({
      where: { address: address.toLowerCase() }
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          address: address.toLowerCase()
        }
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        error: { message: 'Account is deactivated' }
      });
    }

    // Generate JWT token
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new Error('JWT_SECRET not configured');
    }

    const payload = {
        userId: user.id,
        address: user.address
      };
      const token = jwt.sign(
         payload,
         process.env.JWT_SECRET as string,
         { expiresIn: '24h' }
       );

    res.json({
      success: true,
      data: {
        token,
        user: {
          id: user.id,
          address: user.address,
          email: user.email,
          username: user.username,
          createdAt: user.createdAt
        }
      }
    });
  } catch (error) {
    return next(error);
  }
});

// POST /api/auth/nonce
router.post('/nonce', async (req, res, next) => {
  try {
    const { address } = req.body;

    if (!address) {
      return res.status(400).json({
        success: false,
        error: { message: 'Address is required' }
      });
    }

    // Generate a nonce message for signing
    const nonce = Math.floor(Math.random() * 1000000);
    const timestamp = Date.now();
    const message = `Sign this message to authenticate with Tokenized Trading Account.\n\nNonce: ${nonce}\nTimestamp: ${timestamp}`;

    res.json({
      success: true,
      data: {
        message,
        nonce,
        timestamp
      }
    });
  } catch (error) {
    return next(error);
  }
});

// POST /api/auth/refresh
router.post('/refresh', async (req, res, next) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        error: { message: 'Token is required' }
      });
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw new Error('JWT_SECRET not configured');
    }

    // Verify the existing token (even if expired)
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET as string, { ignoreExpiration: true }) as any;
    } catch (error) {
      return res.status(401).json({
        success: false,
        error: { message: 'Invalid token' }
      });
    }

    // Check if user still exists and is active
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId }
    });

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        error: { message: 'User not found or inactive' }
      });
    }

    // Generate new token
    const payload = {
        userId: user.id,
        address: user.address
      };
      const newToken = jwt.sign(
         payload,
         process.env.JWT_SECRET as string,
         { expiresIn: '24h' }
       );

    res.json({
      success: true,
      data: {
        token: newToken,
        user: {
          id: user.id,
          address: user.address,
          email: user.email,
          username: user.username,
          createdAt: user.createdAt
        }
      }
    });
  } catch (error) {
    return next(error);
  }
});

export default router;