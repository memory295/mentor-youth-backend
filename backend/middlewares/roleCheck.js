const { errorResponse, forbiddenResponse } = require('../utils/responses');

// Higher-order function that returns middleware
const roleCheck = (allowedRoles) => {
  return (req, res, next) => {
    try {
      // Ensure user is logged in and has a valid role
      if (!req.user || !allowedRoles.includes(req.user.role)) {
        return forbiddenResponse(res, 'Access denied: Insufficient role');
      }
      next();
    } catch (err) {
      errorResponse(res, 'Internal Server Error');
    }
  };
};

// Specific role checkers for convenience
const adminCheck = roleCheck(['admin']);
const mentorCheck = roleCheck(['admin', 'mentor']);
const menteeCheck = roleCheck(['admin', 'mentee']);

module.exports = {
  roleCheck,
  adminCheck,
  mentorCheck,
  menteeCheck
};
