const logger = require('../utils/logger');
const ApiResponse = require('../utils/apiResponse');

function errorHandler(err, req, res, next) {
  logger.error('Unhandled error:', {
    error: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    ip: req.ip
  });

  if (err.name === 'ValidationError') {
    return ApiResponse.badRequest(res, err.message);
  }

  if (err.code === '23505') {
    return ApiResponse.conflict(res, 'Resource already exists');
  }

  if (err.code === '23503') {
    return ApiResponse.badRequest(res, 'Referenced resource not found');
  }

  if (err.type === 'entity.parse.failed') {
    return ApiResponse.badRequest(res, 'Invalid JSON in request body');
  }

  const message = process.env.NODE_ENV === 'production' 
    ? 'Internal server error' 
    : err.message;

  return ApiResponse.error(res, message);
}

function notFoundHandler(req, res) {
  return ApiResponse.notFound(res, `Route ${req.originalUrl} not found`);
}

module.exports = { errorHandler, notFoundHandler };
