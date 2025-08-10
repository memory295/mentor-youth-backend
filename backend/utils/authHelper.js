const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { errorResponse } = require('./responses');

// Enhanced password hashing with error handling
const hashPassword = async (password) => {
  try {
    if (!password || typeof password !== 'string') {
      throw new Error('Invalid password format');
    }
    const salt = await bcrypt.genSalt(12); // Increased salt rounds for better security
    return await bcrypt.hash(password, salt);
  } catch (err) {
    console.error('Password hashing error:', err);
    throw new Error('Password processing failed');
  }
};

// Secure password comparison
const comparePassword = async (password, hashedPassword) => {
  try {
    if (!password || !hashedPassword) return false;
    return await bcrypt.compare(password, hashedPassword);
  } catch (err) {
    console.error('Password comparison error:', err);
    return false;
  }
};

// JWT token generation with enhanced options
const generateToken = (payload) => {
  try {
    if (!payload || typeof payload !== 'object') {
      throw new Error('Invalid token payload');
    }
    
    return jwt.sign(payload, process.env.JWT_SECRET, {
      expiresIn: '7d', // Longer token lifespan (adjust as needed)
      issuer: 'mentor-youth-linkup',
      algorithm: 'HS256'
    });
  } catch (err) {
    console.error('Token generation error:', err);
    throw new Error('Token generation failed');
  }
};

// Robust token verification
const verifyToken = (token) => {
  try {
    if (!token) throw new Error('No token provided');
    
    return jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
      issuer: 'mentor-youth-linkup'
    });
  } catch (err) {
    console.error('Token verification error:', err);
    throw new Error('Invalid or expired token');
  }
};

// Generate random token (for password resets, etc.)
const generateRandomToken = (bytes = 32) => {
  return crypto.randomBytes(bytes).toString('hex');
};

module.exports = {
  hashPassword,
  comparePassword,
  generateToken,
  verifyToken,
  generateRandomToken
};