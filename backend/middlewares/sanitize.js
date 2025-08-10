const { body, query, param } = require('express-validator');

const sanitizers = {
  // Enhanced user input sanitizer for mentee onboarding
  sanitizeUserInput: [
    body('userId').toInt(),
    body('fullName').trim().escape(),
    body('current_education').trim().escape(),
    body('graduation_year').toInt(),
    body('interests').trim().escape(),
    body('goals').trim().escape(),
    body('preferredCommunication').trim().escape(),
    body('availability').trim().escape(),
    body('timezone').trim().escape(),
    body('linkedin').trim().customSanitizer(value => {
      return value ? value.replace(/[^a-zA-Z0-9-_:/.]/g, '') : value;
    }),
    body('github').trim().customSanitizer(value => {
      return value ? value.replace(/[^a-zA-Z0-9-_:/.]/g, '') : value;
    }),
    body('portfolio').trim().customSanitizer(value => {
      return value ? value.replace(/[^a-zA-Z0-9-_:/.]/g, '') : value;
    })
  ],

  // Enhanced pagination sanitizer
  sanitizePagination: [
    query('page').default(1).toInt().customSanitizer(value => {
      return Math.max(1, value);
    }),
    query('limit').default(10).toInt().customSanitizer(value => {
      return Math.min(Math.max(1, value), 100);
    }),
    query('search').trim().escape(),
    query('sort').trim().escape(),
    query('filter').customSanitizer(value => {
      try {
        return value ? JSON.parse(value) : {};
      } catch {
        return {};
      }
    })
  ],

  // Enhanced ID sanitizer
  sanitizeIdParam: [
    param('id').toInt().customSanitizer(value => {
      return Math.abs(value);
    })
  ],

  // New: File upload sanitizer
  sanitizeFileUpload: [
    body('filename').trim().escape(),
    body('filetype').trim().escape(),
    body('filesize').toInt()
  ]
};

module.exports = sanitizers;