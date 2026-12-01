import { ApiError } from '../utils/errorHandler.js';

/**
 * Tiny in-memory fixed-window rate limiter (single instance deployment).
 */
export const rateLimit = ({ windowMs, max, message = 'Too many attempts, please try again in a few minutes' }) => {
  const hits = new Map();

  setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) hits.delete(key);
    }
  }, windowMs).unref();

  return (req, res, next) => {
    const key = req.ip;
    const now = Date.now();
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      throw new ApiError(429, message, [], 'RATE_LIMITED');
    }
    next();
  };
};

export default rateLimit;
