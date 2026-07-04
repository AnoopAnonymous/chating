const { verifyAccessToken } = require('../utils/jwt');
const { pool } = require('../config/database');
const ApiResponse = require('../utils/apiResponse');

async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return ApiResponse.unauthorized(res, 'No token provided');
    }

    const token = authHeader.split(' ')[1];

    try {
      const decoded = verifyAccessToken(token);
      
      const result = await pool.query(
        'SELECT id, phone, username, name, avatar_url, status FROM users WHERE id = $1',
        [decoded.userId]
      );

      if (result.rows.length === 0) {
        return ApiResponse.unauthorized(res, 'User not found');
      }

      req.user = result.rows[0];
      next();
    } catch (jwtError) {
      if (jwtError.name === 'TokenExpiredError') {
        return ApiResponse.unauthorized(res, 'Token expired');
      }
      return ApiResponse.unauthorized(res, 'Invalid token');
    }
  } catch (error) {
    console.error('Auth middleware error:', error);
    return ApiResponse.error(res, 'Authentication failed');
  }
}

function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = verifyAccessToken(token);
    req.userId = decoded.userId;
  } catch (error) {
    // Token invalid but optional, continue
  }
  
  next();
}

module.exports = { authMiddleware, optionalAuth };
