const jwt = require('jsonwebtoken'); // Added import
const { validationResult } = require('express-validator');
const { hashPassword, comparePassword } = require('../utils/authHelper');
const User = require('../models/User');
const MentorProfile = require('../models/MentorProfile');
const MenteeProfile = require('../models/MenteeProfile');
const db = require('../config/database');
const { successResponse, errorResponse } = require('../utils/responses');

exports.register = async (req, res) => {
  console.log("REGISTER BODY:", req.body);

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log("Validation errors:", errors.array());
    return errorResponse(res, 'Validation failed', 400, { errors: errors.array() });
  }

  try {
    const { full_name, email, password, role } = req.body;

    if (!full_name || !email || !password || !role) {
      console.log("Missing fields:", { full_name, email, password, role });
      return errorResponse(res, 'Missing required fields', 400, {
        errors: { general: 'All fields are required' }
      });
    }

    if (typeof full_name !== 'string' || full_name.trim() === '') {
      console.log("Invalid full_name:", full_name);
      return errorResponse(res, 'Full name must be a non-empty string', 400);
    }

    const existingUser = await User.findByEmail(email);
    if (existingUser) {
      console.log("Email already exists:", email);
      return errorResponse(res, 'Email already in use', 400, {
        errors: { email: 'Email is already registered' }
      });
    }

    const password_hash = await hashPassword(password);
    console.log("Creating user with:", { email, full_name, role, status: 'pending' });
    const user = await User.create({
      email,
      password_hash,
      full_name,
      role,
      status: 'pending',
      profile_complete: 0
    });

    console.log("User created:", user);
    if (role === 'mentor') {
      console.log("Creating mentor profile for user:", user.id, "with full_name:", full_name);
      const mentorProfile = await MentorProfile.create(user.id, full_name);
      console.log("Mentor profile created:", mentorProfile);
    } else if (role === 'mentee') {
      console.log("Creating mentee profile for user:", user.id, "with full_name:", full_name);
      const [result] = await db.query(
        `INSERT INTO mentee_profiles (user_id, full_name) VALUES (?, ?)`,
        [user.id, full_name]
      );
      console.log("Mentee profile insertion result:", result);
    }

    // Generate JWT token for immediate login
    const token = jwt.sign(
      { 
        userId: user.id, 
        email: user.email, 
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        status: user.status
      }
    });
  } catch (err) {
    console.error('Detailed registration error:', {
      message: err.message,
      stack: err.stack,
      body: req.body
    });
    errorResponse(res, 'Registration failed', 500, {
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      console.warn('Missing login credentials:', { email, password: password ? 'provided' : 'missing' });
      return errorResponse(res, 'Email and password are required', 400);
    }

    const user = await User.findByEmail(email);
    if (!user) {
      console.warn('User not found:', { email });
      return errorResponse(res, 'Invalid email or password', 401);
    }

    const isMatch = await comparePassword(password, user.password_hash);
    if (!isMatch) {
      console.warn('Invalid password attempt:', { email });
      return errorResponse(res, 'Invalid email or password', 401);
    }

    // Fetch profile based on role
    let profile = null;
    if (user.role === 'mentor') {
      profile = await MentorProfile.findByUserId(user.id);
    } else if (user.role === 'mentee') {
      const [menteeProfile] = await db.query(
        `SELECT * FROM mentee_profiles WHERE user_id = ?`,
        [user.id]
      );
      profile = menteeProfile[0] || null;
    }

    if (user.role !== 'admin' && !profile) {
      console.warn('No profile found for user:', { userId: user.id, role: user.role });
      return errorResponse(res, 'User profile not found', 404);
    }

    // Generate JWT
    const token = jwt.sign(
      { id: user.id, role: user.role, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: '7d', issuer: 'mentor-youth-linkup' }
    );

    console.log('User logged in:', { userId: user.id, role: user.role, email });
    res.json({
      success: true,
      message: 'Login successful',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        full_name: user.full_name,
        status: user.status,
        profile_complete: user.profile_complete,
        profile: profile || null
      },
      token
    });
  } catch (err) {
    console.error('Login error:', {
      message: err.message,
      stack: err.stack,
      body: req.body
    });
    errorResponse(res, 'Login failed', 500);
  }
};

exports.getStatus = async (req, res) => {
  try {
    if (!req.auth?.user?.id) {
      console.warn('Missing req.auth.user in getStatus', { auth: req.auth });
      return errorResponse(res, 'Authentication data missing', 401);
    }

    const userId = req.auth.user.id;
    const [user] = await db.query(
      `SELECT status, role FROM users WHERE id = ?`,
      [userId]
    );

    if (!user.length) {
      console.warn('User not found:', { userId });
      return errorResponse(res, 'User not found', 404);
    }

    console.log('User status retrieved:', { userId, status: user[0].status, role: user[0].role });
    successResponse(res, {
      status: user[0].status,
      role: user[0].role
    }, 200);
  } catch (err) {
    console.error('Status check error:', {
      message: err.message,
      stack: err.stack
    });
    errorResponse(res, 'Failed to retrieve status', 500);
  }
};