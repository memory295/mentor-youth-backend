const User = require('../models/User');
const MentorProfile = require('../models/MentorProfile');
const MenteeProfile = require('../models/MenteeProfile');
const { successResponse, errorResponse, notFoundResponse, forbiddenResponse } = require('../utils/responses');

exports.getAllUsers = async (req, res) => {
  try {
    const { role, status, limit = 10, page = 1 } = req.query;
    const offset = (page - 1) * limit;

    const where = {};
    if (role) where.role = role;
    if (status) where.status = status;

    const users = await User.findAll(where, limit, offset);
    const total = await User.count(where);

    successResponse(res, {
      users,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return notFoundResponse(res, 'User not found');
    }

    // Don't return password hash
    delete user.password_hash;

    // Get profile based on role
    let profile;
    if (user.role === 'mentor') {
      profile = await MentorProfile.getWithUserDetails(user.id);
    } else if (user.role === 'mentee') {
      profile = await MenteeProfile.getWithUserDetails(user.id);
    }

    successResponse(res, { user, profile });
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.updateUser = async (req, res) => {
  try {
    const userId = req.params.id;
    const updates = req.body;

    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return notFoundResponse(res, 'User not found');
    }

    // Only allow admins or the user themselves to update
    if (req.user.role !== 'admin' && req.user.id !== parseInt(userId)) {
      return forbiddenResponse(res);
    }

    // If password is being updated, hash it first
    if (updates.password) {
      updates.password_hash = await hashPassword(updates.password);
      delete updates.password;
    }

    // Update user
    const updatedUser = await User.update(userId, updates);
    delete updatedUser.password_hash;

    successResponse(res, updatedUser);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const userId = req.params.id;

    // Check if user exists
    const user = await User.findById(userId);
    if (!user) {
      return notFoundResponse(res, 'User not found');
    }

    // Only allow admins or the user themselves to delete
    if (req.user.role !== 'admin' && req.user.id !== parseInt(userId)) {
      return forbiddenResponse(res);
    }

    // Delete user
    await User.delete(userId);

    successResponse(res, { message: 'User deleted successfully' });
  } catch (err) {
    errorResponse(res, err.message);
  }
};