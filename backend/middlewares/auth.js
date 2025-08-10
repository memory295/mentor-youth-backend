const jwt = require('jsonwebtoken');
const { errorResponse } = require('../utils/responses');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.warn('Missing or malformed Authorization header', { url: req.originalUrl, path: req.path });
      return errorResponse(res, 'Authentication token required', 401);
    }

    const token = authHeader.replace('Bearer ', '').trim();
    if (!token) {
      return errorResponse(res, 'Authentication token required', 401);
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'mentor-youth-linkup',
      ignoreExpiration: false,
      maxAge: '7d'
    });

    if (!decoded?.id) {
      console.warn('Invalid token payload', { decoded });
      return errorResponse(res, 'Invalid token payload', 401);
    }

    const user = await User.findById(decoded.id);
    if (!user) {
      console.warn('Token valid but user not found', { userId: decoded.id });
      return errorResponse(res, 'User account not found', 401);
    }

    // Normalize URL for comparison
    const normalizedUrl = req.originalUrl.replace(/\/+$/, ''); // Remove trailing slashes
    const onboardingPaths = ['/api/mentee/onboard', '/api/mentors/onboard'];
    const isOnboardingRequest = onboardingPaths.includes(normalizedUrl) && req.method === 'POST';

    // Log for debugging
    console.log('Auth Middleware:', {
      originalUrl: req.originalUrl,
      path: req.path,
      normalizedUrl,
      isOnboardingRequest,
      method: req.method,
      userStatus: user.status,
      userRole: user.role
    });

    // For non-onboarding requests, require active status
    if (!isOnboardingRequest && user.status !== 'active') {
      console.warn('Inactive account access attempt', {
        userId: user.id,
        status: user.status,
        path: req.path
      });
      return errorResponse(res, `Account is ${user.status}. Please contact support.`, 403);
    }

    req.auth = {
      user: {
        id: user.id,
        userId: user.id,
        role: user.role,
        email: user.email,
        full_name: user.full_name,
        status: user.status
      },
      token: token,
      tokenIssuedAt: new Date(decoded.iat * 1000),
      tokenExpiresAt: new Date(decoded.exp * 1000) // Fixed: Changed 'ols' to 'Date'
    };

    // Add headers for tracking
    res.header('X-Authenticated-User', user.id);
    res.header('X-Auth-Role', user.role);
    res.header('X-Auth-Status', user.status);
    res.header('X-Token-Expires', new Date(decoded.exp * 1000).toISOString());

    // Update last active timestamp (silent fail if error)
    try {
      await User.update(user.id, { last_active_at: new Date() });
    } catch (err) {
      console.warn('Could not update last active timestamp', err.message);
    }

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      console.warn('Expired token attempt');
      return errorResponse(res, 'Session expired. Please log in again.', 401, {
        code: 'TOKEN_EXPIRED',
        redirect: '/login'
      });
    }

    if (err.name === 'JsonWebTokenError') {
      console.warn('Invalid token attempt', { error: err.message });
      return errorResponse(res, 'Invalid authentication token', 401, {
        code: 'INVALID_TOKEN',
        redirect: '/login'
      });
    }

    console.error('Authentication error:', {
      message: err.message,
      stack: err.stack,
      path: req.path
    });

    return errorResponse(res, 'Authentication failed', 401, {
      code: 'AUTH_FAILURE'
    });
  }
};

auth.allowPendingForOnboarding = async (req, res, next) => {
  const normalizedUrl = req.originalUrl.replace(/\/+$/, ''); // Remove trailing slashes
  const onboardingPaths = ['/api/mentee/onboard', '/api/mentors/onboard'];
  if (onboardingPaths.includes(normalizedUrl) && req.method === 'POST') {
    try {
      const authHeader = req.header('Authorization');
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        console.warn('Missing or malformed Authorization header for onboarding', { url: req.originalUrl, path: req.path });
        return errorResponse(res, 'Authentication token required', 401);
      }

      const token = authHeader.replace('Bearer ', '').trim();
      const decoded = jwt.verify(token, process.env.JWT_SECRET, {
        algorithms: ['HS256'],
        issuer: 'mentor-youth-linkup',
        ignoreExpiration: false,
        maxAge: '7d'
      });

      const user = await User.findById(decoded.id);
      if (!user) {
        console.warn('User not found for onboarding', { userId: decoded.id });
        return errorResponse(res, 'User account not found', 401);
      }

      // Allow only pending mentors or mentees to access their respective onboarding
      const isMenteeOnboarding = normalizedUrl === '/api/mentee/onboard' && user.role === 'mentee';
      const isMentorOnboarding = normalizedUrl === '/api/mentors/onboard' && user.role === 'mentor';
      if (user.status === 'pending' && (isMenteeOnboarding || isMentorOnboarding)) {
        req.auth = {
          user: {
            id: user.id,
            userId: user.id,
            role: user.role,
            email: user.email,
            full_name: user.full_name,
            status: user.status
          },
          token: token,
          tokenIssuedAt: new Date(decoded.iat * 1000),
          tokenExpiresAt: new Date(decoded.exp * 1000) // Fixed: Changed 'ols' to 'Date'
        };
        console.log('Onboarding allowed for pending user:', {
          userId: user.id,
          role: user.role,
          url: normalizedUrl
        });
        return next();
      }

      console.warn('Unauthorized onboarding attempt', {
        userId: user.id,
        role: user.role,
        status: user.status,
        url: normalizedUrl
      });
      return errorResponse(res, 'Only pending users can access onboarding', 403, {
        code: 'INVALID_ROLE_OR_STATUS'
      });
    } catch (err) {
      console.error('Onboarding auth error:', {
        message: err.message,
        stack: err.stack,
        url: req.originalUrl
      });
      return errorResponse(res, 'Authentication failed', 401, {
        code: 'AUTH_FAILURE'
      });
    }
  }
  return auth(req, res, next);
};

auth.requireRole = (requiredRole) => {
  return (req, res, next) => {
    if (!req.auth?.user) {
      console.warn('Role check without authentication', {
        path: req.path,
        ip: req.ip
      });
      return errorResponse(res, 'Authentication required', 401);
    }

    if (req.auth.user.role !== requiredRole) {
      console.warn('Role violation', {
        required: requiredRole,
        actual: req.auth.user.role,
        userId: req.auth.user.id,
        path: req.path
      });
      return errorResponse(res, `Requires ${requiredRole} privileges`, 403, {
        code: 'ROLE_VIOLATION'
      });
    }

    next();
  };
};

module.exports = auth;