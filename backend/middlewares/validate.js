const { validationResult } = require('express-validator');
const { errorResponse } = require('../utils/responses');

const validate = (validations) => {
  return async (req, res, next) => {
    try {
      // Run all validation rules
      await Promise.all(validations.map(validation => validation.run(req)));

      const errors = validationResult(req);
      if (errors.isEmpty()) {
        return next();
      }

      // Enhanced error formatting
      const formattedErrors = errors.array().reduce((acc, error) => {
        const field = error.param;
        const type = error.msg.includes('required') ? 'required' : 
                    error.msg.includes('valid') ? 'format' : 'validation';
        
        if (!acc[field]) {
          acc[field] = [];
        }
        
        acc[field].push({
          message: error.msg,
          type: type,
          value: error.value
        });
        
        return acc;
      }, {});

      return errorResponse(res, {
        code: 'VALIDATION_ERROR',
        message: 'Please correct the highlighted fields',
        errors: formattedErrors
      }, 422);

    } catch (err) {
      console.error('Validation middleware error:', err);
      return errorResponse(res, {
        code: 'SERVER_ERROR',
        message: 'Validation processing failed'
      }, 500);
    }
  };
};

// Additional validation helper
const validateRequest = (schema) => {
  return (req, res, next) => {
    const { error } = schema.validate(req.body, { abortEarly: false });
    if (error) {
      const formattedErrors = error.details.reduce((acc, detail) => {
        const field = detail.path.join('.');
        if (!acc[field]) {
          acc[field] = [];
        }
        acc[field].push({
          message: detail.message,
          type: detail.type,
          context: detail.context
        });
        return acc;
      }, {});
      
      return errorResponse(res, {
        code: 'SCHEMA_VALIDATION_ERROR',
        message: 'Invalid request data',
        errors: formattedErrors
      }, 400);
    }
    next();
  };
};

module.exports = {
  validate,
  validateRequest
};