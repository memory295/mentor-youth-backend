const { errorResponse } = require('../utils/responses');
const { AppError } = require('../utils/errorHandler');

const errorHandler = (err, req, res, next) => {
  // Log error for debugging
  console.error(err.stack);

  // Handle specific error types
  if (err instanceof AppError) {
    return errorResponse(res, err.message, err.statusCode);
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return errorResponse(res, 'Invalid token', 401);
  }

  if (err.name === 'TokenExpiredError') {
    return errorResponse(res, 'Token expired', 401);
  }

  // Handle validation errors
  if (err.name === 'ValidationError') {
    return errorResponse(res, err.message, 400);
  }

  // Handle database errors
  if (err.code === 'ER_DUP_ENTRY') {
    return errorResponse(res, 'Duplicate entry', 409);
  }

  // Default error handler
  errorResponse(res, 'Something went wrong', 500);
};

module.exports = errorHandler;