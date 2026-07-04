const rateLimit = require('express-rate-limit');
const ApiResponse = require('../utils/apiResponse');

const standardLimiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: ApiResponse.tooManyRequests(null, 'Too many requests, please try again later'),
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => {
    return req.ip || req.headers['x-forwarded-for'] || 'unknown';
  }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: ApiResponse.tooManyRequests(null, 'Too many authentication attempts, please try again later'),
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false
});

const otpLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 3,
  message: ApiResponse.tooManyRequests(null, 'Too many OTP requests, please wait before requesting again'),
  standardHeaders: true,
  legacyHeaders: false
});

const messageLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  message: ApiResponse.tooManyRequests(null, 'Too many messages sent, please slow down'),
  standardHeaders: true,
  legacyHeaders: false
});

const uploadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: ApiResponse.tooManyRequests(null, 'Too many upload requests, please try again later'),
  standardHeaders: true,
  legacyHeaders: false
});

module.exports = {
  standardLimiter,
  authLimiter,
  otpLimiter,
  messageLimiter,
  uploadLimiter
};
