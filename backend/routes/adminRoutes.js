const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Project = require('../models/Project');
const Session = require('../models/Session');
const { Op } = require('sequelize');

// Better error handler wrapper
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// Admin dashboard stats
router.get('/dashboard/stats', async (req, res) => {
  try {
    const [
      userStats,
      projectCount,
      sessionCount
    ] = await Promise.all([
      User.getDashboardStats(),
      Project.count(), // Make sure Project model has count method
      Session.count()  // Now using the Session model we created
    ]);

    res.json({
      success: true,
      data: {
        users: userStats,
        projects: projectCount,
        sessions: sessionCount
      }
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to load dashboard stats'
    });
  }
});

// Pending approvals
router.get('/pending-approvals', asyncHandler(async (req, res) => {
  const pendingUsers = await User.findAll({
    where: { status: 'pending' },
    attributes: ['id', 'full_name', 'email', 'role', 'created_at'],
    order: [['created_at', 'DESC']]
  });

  res.json(pendingUsers);
}));

// Approve user
router.patch('/approve-user/:id', async (req, res) => {
  try {
    const userId = req.params.id;
    console.log(`Attempting to approve user with ID: ${userId}`);
    
    const updatedUser = await User.update(userId, { status: 'active' });
    
    console.log(`User approved:`, updatedUser);
    res.json(updatedUser);
  } catch (error) {
    console.error('Route error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});


  

  



// Recent user activity
router.get('/recent-activity', asyncHandler(async (req, res) => {
  const recentUsers = await User.findAll({
    order: [['updated_at', 'DESC']],
    limit: 5,
    attributes: ['id', 'full_name', 'role', 'updated_at']
  });

  const activities = recentUsers.map(user => ({
    user: user.full_name,
    role: user.role,
    action: "updated their profile",
    time: user.updated_at
  }));

  res.json(activities);
}));

// Global error handler
router.use((err, req, res, next) => {
  console.error('Route error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
});

module.exports = router;