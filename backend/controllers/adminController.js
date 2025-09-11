const { User, Project, Session } = require('../models');

exports.getDashboardStats = async (req, res) => {
  try {
    const currentDate = new Date();
    const lastMonth = new Date(currentDate);
    lastMonth.setMonth(lastMonth.getMonth() - 1);
    
    const lastWeek = new Date(currentDate);
    lastWeek.setDate(lastWeek.getDate() - 7);

    // Get current counts
    const [currentCounts] = await db.execute(`
      SELECT
        (SELECT COUNT(*) FROM users WHERE created_at <= ?) as totalUsers,
        (SELECT COUNT(*) FROM users WHERE role = 'mentor' AND created_at <= ?) as mentors,
        (SELECT COUNT(*) FROM users WHERE role = 'mentee' AND created_at <= ?) as mentees,
        (SELECT COUNT(*) FROM projects WHERE status = 'active' AND created_at <= ?) as activeProjects,
        (SELECT COUNT(*) FROM mentorship_sessions WHERE scheduled_date BETWEEN ? AND ?) as sessions
    `, [currentDate, currentDate, currentDate, currentDate, lastWeek, currentDate]);

    // Get previous month counts for comparison
    const [lastMonthCounts] = await db.execute(`
      SELECT
        (SELECT COUNT(*) FROM users WHERE created_at <= ?) as totalUsers,
        (SELECT COUNT(*) FROM users WHERE role = 'mentor' AND created_at <= ?) as mentors,
        (SELECT COUNT(*) FROM users WHERE role = 'mentee' AND created_at <= ?) as mentees
    `, [lastMonth, lastMonth, lastMonth]);

    // Get previous week counts for comparison
    const [lastWeekCounts] = await db.execute(`
      SELECT
        (SELECT COUNT(*) FROM projects WHERE status = 'active' AND created_at <= ?) as activeProjects,
        (SELECT COUNT(*) FROM mentorship_sessions WHERE scheduled_date BETWEEN ? AND ?) as sessions
    `, [lastWeek, new Date(lastWeek.getTime() - 7 * 24 * 60 * 60 * 1000), lastWeek]);

    // Calculate changes
    const changes = {
      userChange: currentCounts.totalUsers - lastMonthCounts.totalUsers,
      mentorChange: currentCounts.mentors - lastMonthCounts.mentors,
      menteeChange: currentCounts.mentees - lastMonthCounts.mentees,
      projectChange: currentCounts.activeProjects - lastWeekCounts.activeProjects,
      sessionChange: currentCounts.sessions - lastWeekCounts.sessions
    };

    res.json({
      ...currentCounts,
      ...changes
    });
  }  catch (error) {
    console.error('Error in getPendingApprovals:', error); // log actual error
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

exports.getPendingApprovals = async (req, res) => {
  try {
    const pendingUsers = await User.findAll({ 
      where: { status: 'pending' },
      attributes: ['id', 'full_name', 'email', 'role', 'created_at', 'status'],
      order: [['created_at', 'DESC']] // Show newest requests first
    });
    
    res.json(pendingUsers);
  }  catch (error) {
    console.error('Error in getPendingApprovals:', error); // log actual error
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

exports.getRecentActivity = async (req, res) => {
  try {
    // First try to use Activity model if it exists
    if (typeof Activity !== 'undefined') {
      const activities = await Activity.findAll({
        include: [{
          model: User,
          attributes: ['full_name', 'role']
        }],
        order: [['createdAt', 'DESC']],
        limit: 5
      });

      return res.json(activities.map(activity => ({
        user: activity.User.full_name,
        role: activity.User.role,
        action: activity.action,
        time: activity.createdAt
      })));
    }

    // Fallback to user updates if Activity model doesn't exist
    const recentUsers = await User.findAll({
      order: [['updated_at', 'DESC']],
      limit: 5,
      attributes: ['id', 'full_name', 'role', 'updated_at']
    });
    
    res.json(recentUsers.map(user => ({
      user: user.full_name,
      role: user.role,
      action: "updated their profile",
      time: user.updated_at
    })));
  }  catch (error) {
    console.error('Error in getPendingApprovals:', error); // log actual error
    res.status(500).json({ message: 'Internal server error', error: error.message });
  }
};

// Additional utility function to approve users
exports.approveUser = async (req, res) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findByPk(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.status !== 'pending') {
      return res.status(400).json({ message: 'User is not pending approval' });
    }

    await user.update({ status: 'active' });
    
    res.json({ 
      message: 'User approved successfully',
      user: {
        id: user.id,
        full_name: user.full_name,
        role: user.role,
        status: 'active'
      }
    });
  } catch (error) {
    console.error('Error approving user:', error);
    res.status(500).json({ 
      message: 'Failed to approve user',
      error: error.message 
    });
  }
};