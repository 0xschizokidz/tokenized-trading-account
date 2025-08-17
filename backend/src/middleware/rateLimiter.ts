import { Request, Response, NextFunction } from 'express';

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const store: RateLimitStore = {};

const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'); // 15 minutes
const MAX_REQUESTS = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100');

export const rateLimiter = (req: Request, res: Response, next: NextFunction) => {
  const clientId = req.ip || 'unknown';
  const now = Date.now();
  const windowStart = now - WINDOW_MS;

  // Clean up old entries
  Object.keys(store).forEach(key => {
    if (store[key] && store[key].resetTime < windowStart) {
      delete store[key];
    }
  });

  // Initialize or get current count
  if (!store[clientId] || store[clientId].resetTime < windowStart) {
    store[clientId] = {
      count: 1,
      resetTime: now + WINDOW_MS
    };
  } else {
    store[clientId].count++;
  }

  const current = store[clientId];
  const remaining = Math.max(0, MAX_REQUESTS - current.count);
  const resetTime = Math.ceil((current.resetTime - now) / 1000);

  // Set rate limit headers
  res.set({
    'X-RateLimit-Limit': MAX_REQUESTS.toString(),
    'X-RateLimit-Remaining': remaining.toString(),
    'X-RateLimit-Reset': resetTime.toString()
  });

  if (current.count > MAX_REQUESTS) {
    return res.status(429).json({
      success: false,
      error: {
        message: 'Too many requests',
        retryAfter: resetTime
      }
    });
  }

  return next();
};

// Clean up store periodically
setInterval(() => {
  const now = Date.now();
  Object.keys(store).forEach(key => {
    if (store[key] && store[key].resetTime < now) {
      delete store[key];
    }
  });
}, WINDOW_MS);