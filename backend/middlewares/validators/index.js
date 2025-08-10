const { body, query } = require('express-validator');

// Auth Validators
const validateRegister = [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password should be at least 6 characters'),
  body('full_name').notEmpty().withMessage('Full name is required'),
  body('role').isIn(['mentor', 'mentee']).withMessage('Invalid role')
];

const validateLogin = [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').notEmpty().withMessage('Password is required')
];

// Pagination Validator
const validatePagination = [
  query('page').optional().isInt({ min: 1 }).withMessage('Page must be a positive integer'),
  query('limit').optional().isInt({ min: 1 }).withMessage('Limit must be a positive integer')
];

// Project Validators
const validateProjectCreate = [
  body('title').notEmpty().withMessage('Title is required'),
  body('description').notEmpty().withMessage('Description is required'),
  body('deadline').optional().isISO8601().withMessage('Invalid deadline date format')
];

module.exports = {
  // Auth
  validateRegister,
  validateLogin,
  
  // Common
  validatePagination,
  
  // Projects
  validateProjectCreate,
  
  // You can add more validators here as your app grows
  // Example:
  // validateUserUpdate,
  // validateSessionCreate,
};