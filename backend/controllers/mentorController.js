const db = require('../config/database');
const User = require('../models/User');
const MenteeProfile = require('../models/MenteeProfile');
const Mentorship = require('../models/Mentorship');
const {
  successResponse,
  errorResponse,
  notFoundResponse,
  forbiddenResponse
} = require('../utils/responses');

exports.getAllMentorsForMentees = async (req, res) => {
  try {
    // Use direct query since db is already promisified
    const [mentors] = await db.query(`
      SELECT 
        u.id,
        u.full_name,
        u.profile_picture,
        mp.field_of_expertise,
        mp.company,
        mp.years_of_experience,
        mp.bio,
        mp.linkedin_url,
        mp.github_url,
        mp.skills,
        mp.is_profile_complete,
        mp.approval_status,
        (SELECT COUNT(*) FROM mentorships WHERE mentor_id = u.id AND status = 'completed') as completed_mentorships,
        (SELECT AVG(rating) FROM mentorship_reviews WHERE mentor_id = u.id) as avg_rating
      FROM users u
      JOIN mentor_profiles mp ON u.id = mp.user_id
      WHERE u.role = 'mentor' 
      AND u.status = 'active' 
      AND (mp.approval_status = 'approved' OR mp.approval_status IS NULL)
      AND (mp.is_profile_complete = 1 OR u.profile_complete = 1)
      ORDER BY completed_mentorships DESC, avg_rating DESC
    `);

    // Convert results to an array if it's not already
    const mentorsArray = Array.isArray(mentors) ? mentors : Object.values(mentors).filter(item => typeof item === 'object');
    
    // Format the mentor data
    const formattedMentors = mentorsArray.map(mentor => ({
      id: mentor.id,
      full_name: mentor.full_name,
      profile_picture: mentor.profile_picture,
      field_of_expertise: mentor.field_of_expertise ? mentor.field_of_expertise.split(',').map(field => field.trim()) : [],
      company: mentor.company || 'Not specified',
      years_of_experience: mentor.years_of_experience || 0,
      bio: mentor.bio || '',
      linkedin_url: mentor.linkedin_url,
      github_url: mentor.github_url,
      available_for_mentorship: mentor.available_for_mentorship === 1,
      avg_rating: mentor.avg_rating ? parseFloat(mentor.avg_rating).toFixed(1) : null
    }));

    // Send the response
    res.json({
      success: true,
      data: formattedMentors
    });
  } catch (err) {
    console.error('Error fetching mentors:', err);
    errorResponse(res, 'Failed to fetch mentors');
  }
};

// Helper function to format time difference
function formatTimeDifference(date) {
  const now = new Date();
  const then = new Date(date);
  const diffInHours = Math.floor((now - then) / (1000 * 60 * 60));
  
  if (diffInHours < 1) return 'Just now';
  if (diffInHours < 24) return `${diffInHours} hours ago`;
  if (diffInHours < 48) return 'Yesterday';
  return `${Math.floor(diffInHours / 24)} days ago`;
}

// Helper function to format date
function formatDate(date) {
  const d = new Date(date);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  if (d.toDateString() === today.toDateString()) {
    return `Today, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
  }
  if (d.toDateString() === tomorrow.toDateString()) {
    return `Tomorrow, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
  }
  return d.toLocaleDateString('en-US', { 
    month: 'short', 
    day: 'numeric', 
    hour: 'numeric', 
    minute: '2-digit' 
  });
}

exports.getDashboardData = async (req, res) => {
  try {
    const mentorId = req.auth.user.id;

    // Get active mentees count
    const [activeMentees] = await db.execute(
      `SELECT COUNT(*) as count FROM mentorships 
       WHERE mentor_id = ? AND status = 'active'`,
      [mentorId]
    );

    // Get active projects count (with fallback if projects table doesn't exist)
    let activeProjects = [{ count: 0 }];
    try {
      const [result] = await db.execute(
        `SELECT COUNT(*) as count FROM projects 
         WHERE mentor_id = ? AND status = 'active'`,
        [mentorId]
      );
      activeProjects = result;
    } catch (err) {
      console.warn('Projects table may not exist:', err.message);
    }

    // Get upcoming sessions count (with fallback if mentorship_sessions table doesn't exist)
    let upcomingSessions = [{ count: 0 }];
    try {
      const [result] = await db.execute(
        `SELECT COUNT(*) as count FROM mentorship_sessions 
         WHERE mentor_id = ? AND status = 'scheduled' AND scheduled_date > NOW()`,
        [mentorId]
      );
      upcomingSessions = result;
    } catch (err) {
      console.warn('Mentorship_sessions table may not exist:', err.message);
    }

    // Get unread messages count
    let unreadMessages = [{ count: 0 }];
    try {
      const [result] = await db.execute(
        `SELECT COUNT(*) as count FROM messages 
         WHERE receiver_id = ? AND is_read = false`,
        [mentorId]
      );
      unreadMessages = result;
    } catch (err) {
      console.warn('Messages table may not exist:', err.message);
    }

    // Get recent mentee activities (using recent mentorships as proxy)
    let recentActivities = [];
    try {
      const [result] = await db.execute(
        `SELECT 
          u.full_name as mentee_name,
          'Started mentorship' as action,
          'General mentorship' as project,
          m.created_at as time
         FROM mentorships m
         JOIN users u ON m.mentee_id = u.id
         WHERE m.mentor_id = ?
         ORDER BY m.created_at DESC
         LIMIT 4`,
        [mentorId]
      );
      recentActivities = result;
    } catch (err) {
      console.warn('Could not fetch recent activities:', err.message);
    }

    // Get upcoming sessions list (with fallback)
    let upcomingSessions_list = [];
    try {
      const [result] = await db.execute(
        `SELECT 
          u.full_name as mentee_name,
          ms.session_title as topic,
          ms.scheduled_date,
          ms.duration
         FROM mentorship_sessions ms
         JOIN users u ON ms.mentee_id = u.id
         WHERE ms.mentor_id = ? AND ms.status = 'scheduled' AND ms.scheduled_date > NOW()
         ORDER BY ms.scheduled_date ASC
         LIMIT 3`,
        [mentorId]
      );
      upcomingSessions_list = result;
    } catch (err) {
      console.warn('Could not fetch upcoming sessions:', err.message);
    }

    // Format the data
    const dashboardData = {
      activeMentees: activeMentees[0]?.count || 0,
      activeProjects: activeProjects[0]?.count || 0,
      upcomingSessions: upcomingSessions[0]?.count || 0,
      unreadMessages: unreadMessages[0]?.count || 0,
      recentActivities: recentActivities.map(activity => ({
        mentee_name: activity.mentee_name,
        action: activity.action,
        project: activity.project || 'General mentorship',
        time: formatTimeDifference(activity.time)
      })),
      upcomingSessions_list: upcomingSessions_list.map(session => ({
        mentee_name: session.mentee_name,
        topic: session.topic || 'Mentorship session',
        scheduled_date: formatDate(session.scheduled_date),
        duration: `${session.duration || 60} min`
      }))
    };

    successResponse(res, dashboardData);
  } catch (err) {
    console.error('Mentor dashboard error:', err);
    errorResponse(res, err.message);
  }
};

exports.getAllMentees = async (req, res) => {
  try {
    const { education_level, graduation_year, limit = 10, page = 1 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        u.id, 
        u.full_name, 
        u.email, 
        mp.current_education, 
        mp.graduation_year, 
        mp.interests, 
        mp.goals,
        mp.linkedin_url,
        mp.github_url,
        mp.portfolio_url
      FROM users u
      JOIN mentee_profiles mp ON u.id = mp.user_id
      WHERE u.role = 'mentee' AND u.status = 'active' AND u.profile_complete = 1
      ORDER BY mp.created_at DESC
    `;

    const params = [];

    if (education_level) {
      query += ' AND mp.current_education LIKE ?';
      params.push(`%${education_level}%`);
    }

    if (graduation_year) {
      query += ' AND mp.graduation_year = ?';
      params.push(graduation_year);
    }

    query += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [mentees] = await db.query(query, params);

    const [totalResult] = await db.query(`
      SELECT COUNT(*) as count
      FROM users u
      JOIN mentee_profiles mp ON u.id = mp.user_id
      WHERE u.role = 'mentee' AND u.status = 'active' AND u.profile_complete = 1
    `);

    const total = totalResult[0].count;

    successResponse(res, {
      mentees: mentees.map(mentee => ({
        id: mentee.id,
        name: mentee.full_name,
        current_education: mentee.current_education,
        graduation_year: mentee.graduation_year,
        interests: mentee.interests ? mentee.interests.split(',').map(i => i.trim()) : [],
        goals: mentee.goals || 'No goals specified',
        linkedin_url: mentee.linkedin_url || null,
        github_url: mentee.github_url || null,
        portfolio_url: mentee.portfolio_url || null
      })),
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    console.error('Error fetching mentees:', {
      message: err.message,
      stack: err.stack
    });
    errorResponse(res, 'Failed to fetch mentees', 500);
  }
};

exports.getMenteeDetails = async (req, res) => {
  try {
    const menteeId = req.params.id;
    const profile = await MenteeProfile.getWithUserDetails(menteeId);

    if (!profile) {
      return notFoundResponse(res, 'Mentee not found');
    }

    successResponse(res, profile);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.updateMenteeProfile = async (req, res) => {
  try {
    const menteeId = req.params.id;

    if (req.auth.user.role !== 'admin' && req.auth.user.id !== parseInt(menteeId)) {
      return forbiddenResponse(res);
    }

    const updatedProfile = await MenteeProfile.update(menteeId, req.body);

    successResponse(res, updatedProfile);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.getMenteeMentors = async (req, res) => {
  try {
    const menteeId = req.params.id;

    if (req.auth.user.role !== 'admin' && req.auth.user.id !== parseInt(menteeId)) {
      return forbiddenResponse(res);
    }

    const mentors = await Mentorship.findByMentee(menteeId);

    successResponse(res, mentors);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.requestMentorship = async (req, res) => {
  try {
    const mentorId = req.params.id;
    const menteeId = req.auth.user.id;

    const existing = await Mentorship.findExisting(mentorId, menteeId);
    if (existing) {
      return errorResponse(res, 'You have already requested or been assigned to this mentor');
    }

    const newMentorship = await Mentorship.create({
      mentor_id: mentorId,
      mentee_id: menteeId,
      status: 'pending'
    });

    successResponse(res, newMentorship, 201);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.onboardMentee = async (req, res) => {
  let connection;
  try {
    if (!req.auth?.user?.id) {
      console.warn('Missing req.auth.user in onboardMentee', { auth: req.auth });
      return errorResponse(res, 'Authentication data missing', 401);
    }

    const userId = req.auth.user.id;
    const {
      fullName,
      current_education,
      graduation_year,
      interests,
      goals,
      preferredCommunication,
      availability,
      timezone,
      linkedin,
      github,
      portfolio
    } = req.body;

    if (!fullName || !current_education || !graduation_year) {
      console.warn('Missing required fields', { fullName, current_education, graduation_year });
      return errorResponse(res, 'Missing required fields: full_name, current_education, graduation_year', 400);
    }

    connection = await db.getConnection();

    const [existingProfile] = await connection.execute(
      `SELECT id, user_id, full_name FROM mentee_profiles WHERE user_id = ?`,
      [userId]
    );

    console.log('Existing profile check:', { userId, existingProfile });

    let menteeId;
    if (existingProfile.length > 0) {
      await connection.execute(
        `UPDATE mentee_profiles SET
          full_name = ?,
          current_education = ?,
          graduation_year = ?,
          interests = ?,
          goals = ?,
          preferred_communication = ?,
          availability = ?,
          timezone = ?,
          linkedin_url = ?,
          github_url = ?,
          portfolio_url = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE user_id = ?`,
        [
          fullName,
          current_education,
          graduation_year,
          interests || null,
          goals || null,
          preferredCommunication || null,
          availability || null,
          timezone || null,
          linkedin || null,
          github || null,
          portfolio || null,
          userId
        ]
      );
      menteeId = existingProfile[0].id;
      console.log('Mentee profile updated:', { userId, menteeId });
    } else {
      await connection.execute(
        `INSERT INTO mentee_profiles (
          user_id,
          full_name,
          current_education,
          graduation_year,
          interests,
          goals,
          preferred_communication,
          availability,
          timezone,
          linkedin_url,
          github_url,
          portfolio_url
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          userId,
          fullName,
          current_education,
          graduation_year,
          interests || null,
          goals || null,
          preferredCommunication || null,
          availability || null,
          timezone || null,
          linkedin || null,
          github || null,
          portfolio || null
        ]
      );
      const [result] = await connection.execute(
        `SELECT LAST_INSERT_ID() AS insertId`
      );
      menteeId = result[0].insertId;
      console.log('Mentee profile created:', { userId, menteeId });
    }

    await connection.execute(
      `UPDATE users SET profile_complete = 1 WHERE id = ?`,
      [userId]
    );

    successResponse(res, {
      message: 'Mentee profile saved successfully. Awaiting admin approval.',
      menteeId,
      redirectTo: '/waiting-approval'
    }, 201);

  } catch (error) {
    console.error('Database error:', {
      message: error.message,
      stack: error.stack,
      body: req.body
    });
    errorResponse(res, 'Failed to save mentee profile', 500);
  } finally {
    if (connection) connection.release();
  }
};

// Add these to your mentorController.js
exports.getAllMentors = async (req, res) => {
  try {
    const [mentors] = await db.query(`
      SELECT 
        u.id,
        u.full_name,
        u.profile_picture,
        u.status,
        COALESCE(mp.field_of_expertise, '') AS field_of_expertise,
        COALESCE(mp.company, '') AS company,
        COALESCE(mp.years_of_experience, 0) AS years_of_experience,
        COALESCE(mp.skills, '') AS skills,
        COALESCE(mp.bio, '') AS bio,
        mp.linkedin_url,
        mp.github_url,
        (SELECT COUNT(*) FROM mentorships WHERE mentor_id = u.id AND status = 'completed') AS completed_mentorships,
        (SELECT AVG(rating) FROM mentorship_reviews WHERE mentor_id = u.id) AS avg_rating
      FROM users u
      JOIN mentor_profiles mp ON u.id = mp.user_id
      WHERE u.role = 'mentor'
        AND u.status = 'active'
        AND (mp.approval_status = 'approved' OR mp.approval_status IS NULL)
        AND (mp.is_profile_complete = 1 OR u.profile_complete = 1)
      ORDER BY completed_mentorships DESC, avg_rating DESC
    `);

    // Normalize expertise array server-side for consistency (frontend still defensive)
    const formatted = mentors.map(m => ({
      ...m,
      expertise: [
        ...new Set(
          [
            ...(m.field_of_expertise ? m.field_of_expertise.split(',').map(s => s.trim()).filter(Boolean) : []),
            ...(m.skills ? m.skills.split(',').map(s => s.trim()).filter(Boolean) : [])
          ]
        )
      ]
    }));

    successResponse(res, formatted);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.getMentorDetails = async (req, res) => {
  try {
    const mentorId = req.params.id;
    const [mentor] = await db.query(`
      SELECT u.id, u.full_name, u.email, u.status,
             mp.field_of_expertise, mp.company, mp.years_of_experience, 
             mp.skills, mp.linkedin_url, mp.github_url, mp.bio
      FROM users u
      JOIN mentor_profiles mp ON u.id = mp.user_id
      WHERE u.id = ? AND u.role = 'mentor'
    `, [mentorId]);

    if (!mentor.length) {
      return notFoundResponse(res, 'Mentor not found');
    }

    successResponse(res, mentor[0]);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.getMentorMentees = async (req, res) => {
  try {
    const mentorId = req.params.id;
    
    // Verify the requesting user is the mentor or admin
    if (req.auth.user.role !== 'admin' && req.auth.user.id !== parseInt(mentorId)) {
      return forbiddenResponse(res);
    }

    const [mentees] = await db.query(`
      SELECT m.id, u.full_name, u.email, mp.current_education, 
             mp.graduation_year, m.status, m.start_date
      FROM mentorships m
      JOIN users u ON m.mentee_id = u.id
      JOIN mentee_profiles mp ON u.id = mp.user_id
      WHERE m.mentor_id = ?
    `, [mentorId]);

    successResponse(res, mentees);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.requestMentorship = async (req, res) => {
  try {
    const mentorId = req.params.id;
    const menteeId = req.auth.user.id;

    // Check if request already exists
    const [existing] = await db.query(`
      SELECT id FROM mentorships 
      WHERE mentor_id = ? AND mentee_id = ?
    `, [mentorId, menteeId]);

    if (existing.length > 0) {
      return errorResponse(res, 'Mentorship request already exists', 400);
    }

    // Create new request
    const [result] = await db.query(`
      INSERT INTO mentorships (mentor_id, mentee_id, status)
      VALUES (?, ?, 'pending')
    `, [mentorId, menteeId]);

    successResponse(res, { id: result.insertId }, 201);
  } catch (err) {
    errorResponse(res, err.message);
  }
};