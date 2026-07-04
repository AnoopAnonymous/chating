const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const { authMiddleware } = require('../middleware/auth');
const { validate } = require('../middleware/validation');
const { otpLimiter, authLimiter } = require('../middleware/rateLimiter');
const { sendOtpValidation, verifyOtpValidation, refreshTokenValidation } = require('../validators/auth.validator');

router.post('/send-otp', otpLimiter, sendOtpValidation, validate, authController.sendOTP);

router.post('/verify-otp', authLimiter, verifyOtpValidation, validate, authController.verifyOTP);

router.post('/refresh-token', refreshTokenValidation, validate, authController.refreshToken);

router.post('/logout', authController.logout);

router.get('/me', authMiddleware, authController.getMe);

module.exports = router;
