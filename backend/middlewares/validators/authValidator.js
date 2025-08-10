const { body } = require('express-validator');
const Joi = require('joi');

// Express-validator rules
exports.registerRules = [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password should be at least 6 characters long'),
  body('full_name').notEmpty().withMessage('Full name is required'),
  body('role').isIn(['mentor', 'mentee']).withMessage('Invalid role')
];

exports.loginRules = [
  body('email').isEmail().withMessage('Please provide a valid email'),
  body('password').notEmpty().withMessage('Password is required')
];

// Joi schemas
exports.menteeOnboardingSchema = Joi.object({
  userId: Joi.number().integer().required(),
  fullName: Joi.string().min(2).max(255).required()
    .messages({
      'string.empty': 'Full name is required',
      'string.min': 'Full name should be at least {#limit} characters',
      'string.max': 'Full name should not exceed {#limit} characters'
    }),
  current_education: Joi.string().max(255)
    .messages({
      'string.max': 'Education info should not exceed {#limit} characters'
    }),
  graduation_year: Joi.number().integer().min(1900).max(2100)
    .messages({
      'number.base': 'Graduation year must be a number',
      'number.min': 'Graduation year must be after {#limit}',
      'number.max': 'Graduation year must be before {#limit}'
    }),
  interests: Joi.string().allow(''),
  goals: Joi.string().allow(''),
  preferredCommunication: Joi.string().max(255)
    .messages({
      'string.max': 'Communication method should not exceed {#limit} characters'
    }),
  availability: Joi.string().allow(''),
  timezone: Joi.string().max(50)
    .messages({
      'string.max': 'Timezone should not exceed {#limit} characters'
    }),
  linkedin: Joi.string().uri().allow('')
    .messages({
      'string.uri': 'Please provide a valid LinkedIn URL'
    }),
  github: Joi.string().uri().allow('')
    .messages({
      'string.uri': 'Please provide a valid GitHub URL'
    }),
  portfolio: Joi.string().uri().allow('')
    .messages({
      'string.uri': 'Please provide a valid portfolio URL'
    })
}).options({ abortEarly: false });

// Express-validator version (alternative)
exports.menteeOnboardingRules = [
  // ❌ REMOVE this line: body('userId').isInt().withMessage('User ID must be a number'),
  body('fullName')
    .notEmpty().withMessage('Full name is required')
    .isLength({ min: 2, max: 255 }).withMessage('Full name must be between 2-255 characters'),
  body('current_education')
    .optional()
    .isLength({ max: 255 }).withMessage('Education info too long'),
  body('graduation_year')
    .optional()
    .isInt({ min: 1900, max: 2100 }).withMessage('Invalid graduation year'),
  body('preferredCommunication')
    .optional()
    .isLength({ max: 255 }).withMessage('Communication method too long'),
  body('availability')
    .optional()
    .isString(), // ✅ add this to avoid silent fails
  body('timezone')
    .optional()
    .isLength({ max: 50 }).withMessage('Timezone too long'),
  body('linkedin')
    .optional()
    .isURL().withMessage('Invalid LinkedIn URL'),
  body('github')
    .optional()
    .isURL().withMessage('Invalid GitHub URL'),
  body('portfolio')
    .optional()
    .isURL().withMessage('Invalid portfolio URL')
];
