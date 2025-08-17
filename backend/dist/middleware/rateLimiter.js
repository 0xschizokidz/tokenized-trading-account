"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.rateLimiter = void 0;
const store = {};
const WINDOW_MS = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000');
const MAX_REQUESTS = parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100');
const rateLimiter = (req, res, next) => {
    const clientId = req.ip || 'unknown';
    const now = Date.now();
    const windowStart = now - WINDOW_MS;
    Object.keys(store).forEach(key => {
        if (store[key] && store[key].resetTime < windowStart) {
            delete store[key];
        }
    });
    if (!store[clientId] || store[clientId].resetTime < windowStart) {
        store[clientId] = {
            count: 1,
            resetTime: now + WINDOW_MS
        };
    }
    else {
        store[clientId].count++;
    }
    const current = store[clientId];
    const remaining = Math.max(0, MAX_REQUESTS - current.count);
    const resetTime = Math.ceil((current.resetTime - now) / 1000);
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
exports.rateLimiter = rateLimiter;
setInterval(() => {
    const now = Date.now();
    Object.keys(store).forEach(key => {
        if (store[key] && store[key].resetTime < now) {
            delete store[key];
        }
    });
}, WINDOW_MS);
//# sourceMappingURL=rateLimiter.js.map