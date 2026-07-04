const ApiResponse = require('../utils/apiResponse');
const otpService = require('../services/otp.service');
const userService = require('../services/user.service');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const { pool } = require('../config/database');
const { v4: uuidv4 } = require('uuid');

class AuthController {
  async sendOTP(req, res, next) {
    try {
      const { phone } = req.body;
      const result = await otpService.sendOTP(phone);
      return ApiResponse.success(res, { phone }, 'OTP sent successfully');
    } catch (error) {
      if (error.message.includes('wait')) {
        return ApiResponse.badRequest(res, error.message);
      }
      next(error);
    }
  }

  async verifyOTP(req, res, next) {
    try {
      const { phone, code } = req.body;
      
      await otpService.verifyOTP(phone, code);
      
      let user = await userService.getUserByPhone(phone);
      
      if (!user) {
        user = await userService.createUser(phone);
      }

      const accessToken = generateAccessToken(user.id);
      const refreshToken = generateRefreshToken(user.id);

      await pool.query(
        `INSERT INTO refresh_tokens (user_id, token, device_info, expires_at)
         VALUES ($1, $2, $3, NOW() + INTERVAL '30 days')`,
        [user.id, refreshToken, JSON.stringify(req.headers['user-agent'] || 'unknown')]
      );

      return ApiResponse.success(res, {
        user: {
          id: user.id,
          phone: user.phone,
          username: user.username,
          name: user.name,
          avatar_url: user.avatar_url,
          is_verified: user.is_verified
        },
        accessToken,
        refreshToken
      }, 'Authentication successful');
    } catch (error) {
      if (error.message.includes('Invalid') || error.message.includes('expired') || error.message.includes('attempts')) {
        return ApiResponse.badRequest(res, error.message);
      }
      next(error);
    }
  }

  async refreshToken(req, res, next) {
    try {
      const { refreshToken } = req.body;
      
      if (!refreshToken) {
        return ApiResponse.badRequest(res, 'Refresh token is required');
      }

      let decoded;
      try {
        decoded = verifyRefreshToken(refreshToken);
      } catch (error) {
        return ApiResponse.unauthorized(res, 'Invalid refresh token');
      }

      const tokenRecord = await pool.query(
        'SELECT * FROM refresh_tokens WHERE token = $1 AND expires_at > NOW()',
        [refreshToken]
      );

      if (tokenRecord.rows.length === 0) {
        return ApiResponse.unauthorized(res, 'Refresh token expired or revoked');
      }

      const user = await userService.getUserById(decoded.userId);
      
      if (!user) {
        return ApiResponse.unauthorized(res, 'User not found');
      }

      const newAccessToken = generateAccessToken(user.id);
      const newRefreshToken = generateRefreshToken(user.id);

      await pool.query(
        'DELETE FROM refresh_tokens WHERE token = $1',
        [refreshToken]
      );

      await pool.query(
        `INSERT INTO refresh_tokens (user_id, token, device_info, expires_at)
         VALUES ($1, $2, $3, NOW() + INTERVAL '30 days')`,
        [user.id, newRefreshToken, JSON.stringify(req.headers['user-agent'] || 'unknown')]
      );

      return ApiResponse.success(res, {
        accessToken: newAccessToken,
        refreshToken: newRefreshToken
      }, 'Token refreshed successfully');
    } catch (error) {
      next(error);
    }
  }

  async logout(req, res, next) {
    try {
      const { refreshToken } = req.body;
      
      if (refreshToken) {
        await pool.query('DELETE FROM refresh_tokens WHERE token = $1', [refreshToken]);
      }

      return ApiResponse.success(res, null, 'Logged out successfully');
    } catch (error) {
      next(error);
    }
  }

  async getMe(req, res, next) {
    try {
      const user = await userService.getUserById(req.user.id);
      
      if (!user) {
        return ApiResponse.notFound(res, 'User not found');
      }

      return ApiResponse.success(res, { user });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new AuthController();
