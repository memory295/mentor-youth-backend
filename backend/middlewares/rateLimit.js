const rateLimit = require('express-rate-limit');
const { errorResponse } = require('../utils/responses');

// General rate limiter
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  handler: (req, res) => {
    errorResponse(res, 'Too many requests, please try again later', 429);
  }
});

// Strict rate limiter for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // limit each IP to 20 requests per windowMs
  handler: (req, res) => {
    errorResponse(res, 'Too many auth requests, please try again later', 429);
  }
});

module.exports = {
  generalLimiter,
  authLimiter
};