const User = require('../models/User');
const MenteeProfile = require('../models/MenteeProfile');
const Mentorship = require('../models/Mentorship');
const { successResponse, errorResponse, notFoundResponse, forbiddenResponse } = require('../utils/responses');
const db = require('../config/database');

exports.getMenteeProfile = async (req, res) => {
  try {
    const menteeId = req.params.id;

    // Get mentee profile with user details
    const profile = await MenteeProfile.getWithUserDetails(menteeId);
    if (!profile) {
      return notFoundResponse(res, 'Mentee not found');
    }

    successResponse(res, profile);
  } catch (err) {
    errorResponse(res, err.message);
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

    // Only allow the mentee themselves or admin to update
    if (req.user.role !== 'admin' && req.user.id !== parseInt(menteeId)) {
      return forbiddenResponse(res);
    }

    // Update mentee profile
    const updatedProfile = await MenteeProfile.update(menteeId, req.body);

    successResponse(res, updatedProfile);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.getMenteeMentors = async (req, res) => {
  try {
    const menteeId = req.params.id;

    // Verify the requesting user is the mentee or admin
    if (req.user.role !== 'admin' && req.user.id !== parseInt(menteeId)) {
      return forbiddenResponse(res);
    }

    // Get all active mentorships for this mentee
    const mentors = await Mentorship.findByMentee(menteeId);

    successResponse(res, mentors);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.requestMentorship = async (req, res) => {
  try {
    const menteeId = req.user.id;
    const { mentor_id } = req.body;

    // Check if mentor exists and is active
    const mentor = await User.findById(mentor_id);
    if (!mentor || mentor.role !== 'mentor' || mentor.status !== 'active') {
      return notFoundResponse(res, 'Mentor not found or not available');
    }

    // Check if mentorship already exists
    const exists = await Mentorship.exists(mentor_id, menteeId);
    if (exists) {
      return errorResponse(res, 'Mentorship request already exists', 400);
    }

    // Create mentorship request
    const mentorship = await Mentorship.create({
      mentor_id,
      mentee_id: menteeId,
      status: 'pending'
    });

    successResponse(res, mentorship, 201);
  } catch (err) {
    errorResponse(res, err.message);
  }
}; // Fixed: Removed extra closing brace and semicolon

exports.getAllMentees = async (req, res) => {
  try {
    console.log('getAllMentees called by user:', req.auth?.user);
    
    // You may want to adjust this depending on your data model
    const mentees = await MenteeProfile.getAllWithUserDetails();
    console.log('Mentees fetched:', mentees?.length || 0);

    if (!mentees || mentees.length === 0) {
      return res.json({
        success: true,
        data: [],
        message: 'No mentees found'
      });
    }

    res.json({
      success: true,
      data: mentees
    });
  } catch (err) {
    console.error('Error in getAllMentees:', err);
    res.status(400).json({
      success: false,
      error: err.message || 'Failed to fetch mentees'
    });
  }
};


exports.onboardMentee = async (req, res) => {
  let connection;
  try {
    // Verify req.auth.user exists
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

    // Validate required fields
    if (!fullName || !current_education || !graduation_year) {
      console.warn('Missing required fields', { fullName, current_education, graduation_year });
      return errorResponse(res, 'Missing required fields: full_name, current_education, graduation_year', 400);
    }

    connection = await db.getConnection();

    // Check if a profile exists
    const [existingProfile] = await connection.execute(
      `SELECT id, user_id, full_name FROM mentee_profiles WHERE user_id = ?`,
      [userId]
    );

    console.log('Existing profile check:', { userId, existingProfile });

    let menteeId;
    if (existingProfile.length > 0) {
      // Update existing profile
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
      // Insert new profile (fallback)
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

    // Update user profile_complete status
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

exports.getDashboardData = async (req, res) => {
  try {
    const menteeId = req.auth.user.id;
    console.log('Fetching dashboard for mentee:', menteeId); // Add this line

    // Get mentee profile
    const [profile] = await db.execute(
      `SELECT id FROM mentee_profiles WHERE user_id = ?`,
      [menteeId]
    );
    
    console.log('Profile query result:', profile); // Add this line
    
    if (!profile.length) {
      console.log('No profile found for user:', menteeId); // Add this line
      return notFoundResponse(res, 'Mentee profile not found');
    }

    // Get counts
    const [mentorsCount] = await db.execute(
      `SELECT COUNT(*) as count FROM mentorships 
       WHERE mentee_id = ? AND status = 'active'`,
      [menteeId]
    );

    const [completedSessions] = await db.execute(
      `SELECT COUNT(*) as count FROM mentorship_sessions
       WHERE mentee_id = ? AND status = 'completed'`,
      [menteeId]
    );

    const [upcomingSessions] = await db.execute(
      `SELECT COUNT(*) as count FROM mentorship_sessions
       WHERE mentee_id = ? AND status = 'scheduled' AND scheduled_date > NOW()`,
      [menteeId]
    );

    const [pendingRequests] = await db.execute(
      `SELECT COUNT(*) as count FROM mentorships 
       WHERE mentee_id = ? AND status = 'pending'`,
      [menteeId]
    );

    // Get active mentorships
    const [activeMentorships] = await db.execute(
      `SELECT m.id, u.full_name as mentor_name, mp.field_of_expertise as mentor_title, 
              mp.company as mentor_company, m.status, m.start_date, me.goals
       FROM mentorships m
       JOIN users u ON m.mentor_id = u.id
       JOIN mentor_profiles mp ON u.id = mp.user_id
       JOIN mentee_profiles me ON m.mentee_id = me.user_id
       WHERE m.mentee_id = ? AND m.status = 'active'`,
      [menteeId]
    );

    // Get upcoming sessions
    const [upcomingSessionsList] = await db.execute(
  `SELECT ms.id, u.full_name as mentor_name, ms.session_title as session_title, 
          ms.scheduled_date, ms.status
   FROM mentorship_sessions ms
   JOIN users u ON ms.mentor_id = u.id
   WHERE ms.mentee_id = ? AND ms.status = 'scheduled' AND ms.scheduled_date > NOW()
   ORDER BY ms.scheduled_date ASC
   LIMIT 5`,
  [menteeId]
);


    successResponse(res, {
      totalMentors: mentorsCount[0].count,
      completedSessions: completedSessions[0].count,
      upcomingSessions: upcomingSessions[0].count,
      pendingRequests: pendingRequests[0].count,
      activeMentorships: activeMentorships.map(m => ({
        ...m,
        goals: m.goals ? m.goals.split(',').map(g => g.trim()) : []
      })),
      upcomingSessionsList
    });

  } catch (err) {
    errorResponse(res, err.message);
  }
};