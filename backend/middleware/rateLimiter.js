const rateLimit = require('express-rate-limit');

// Global rate limiter - 100 requests per 15 minutes per IP
const globalLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 900000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => process.env.NODE_ENV !== 'production'
});

// Stricter rate limiter for authentication endpoints - 5 requests per 15 minutes
const authLimiter = rateLimit({
  windowMs: 900000,
  max: 5,
  message: 'Too many login attempts, please try again later.',
  skipSuccessfulRequests: true,
  skipFailedRequests: false
});

// Rate limiter for API endpoints - 50 requests per minute per IP
const apiLimiter = rateLimit({
  windowMs: 60000,
  max: 50,
  message: 'Too many requests, please try again later.'
});

module.exports = { globalLimiter, authLimiter, apiLimiter };
