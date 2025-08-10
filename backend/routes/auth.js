const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/database');
const { registerRules, loginRules } = require('../middlewares/validators/authValidator');
const validate = require('../middlewares/validate');

const router = express.Router();

// Enhanced CORS configuration
router.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', process.env.FRONTEND_URL || 'http://localhost:8080');
  res.header('Access-Control-Allow-Credentials', true);
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Access-Control-Expose-Headers', 'X-Auth-Token, X-User-Id');
  next();
});

// Register route with improved token generation
router.post('/api/auth/register', validate(registerRules), async (req, res) => {
  try {
    const { email, password, full_name, role } = req.body;

    // Check if user exists
    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length > 0) {
      return res.status(400).json({ 
        success: false,
        message: 'User already exists',
        errors: { email: 'Email is already registered' }
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create user
    const [result] = await db.query(
      'INSERT INTO users (email, password_hash, full_name, role, status) VALUES (?, ?, ?, ?, "active")',
      [email, hashedPassword, full_name, role]
    );

    // Create profile based on role
    const profileTable = role === 'mentor' ? 'mentor_profiles' : 'mentee_profiles';
    await db.query(`INSERT INTO ${profileTable} (user_id) VALUES (?)`, [result.insertId]);

    // Generate JWT token with enhanced payload
    const token = jwt.sign(
      { 
        id: result.insertId, 
        role,
        email,
        full_name
      },
      process.env.JWT_SECRET,
      { 
        expiresIn: '7d',
        issuer: 'mentor-youth-linkup',
        algorithm: 'HS256'
      }
    );

    // Set auth headers
    res.header('X-Auth-Token', token);
    res.header('X-User-Id', result.insertId);

    res.status(201).json({ 
      success: true,
      message: 'User registered successfully',
      token,
      user: {
        id: result.insertId,
        email,
        full_name,
        role,
        status: 'active'
      }
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ 
      success: false,
      message: 'Server error during registration',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});

// Login route with improved token handling
router.post('/api/auth/login', validate(loginRules), async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if user exists
    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid credentials',
        errors: { email: 'Email not found' }
      });
    }

    const user = users[0];

    // Check password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(400).json({ 
        success: false,
        message: 'Invalid credentials',
        errors: { password: 'Incorrect password' }
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        id: user.id, 
        role: user.role,
        email: user.email,
        full_name: user.full_name
      },
      process.env.JWT_SECRET,
      { 
        expiresIn: '7d',
        issuer: 'mentor-youth-linkup',
        algorithm: 'HS256'
      }
    );

    // Set auth headers
    res.header('X-Auth-Token', token);
    res.header('X-User-Id', user.id);

    res.json({ 
      success: true,
      token, 
      user: { 
        id: user.id, 
        email: user.email, 
        role: user.role, 
        full_name: user.full_name,
        status: user.status || 'active'
      } 
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ 
      success: false,
      message: 'Server error during login',
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
});

// New status check route
router.get('/status', authenticate, authController.getStatus);

module.exports = router;