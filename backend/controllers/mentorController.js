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
    const mentors = await db.query(`
      SELECT u.id, u.full_name, u.email, u.status, 
             mp.job_title, mp.company, mp.years_of_experience, mp.skills
      FROM users u
      JOIN mentor_profiles mp ON u.id = mp.user_id
      WHERE u.role = 'mentor' AND u.status = 'active'
    `);
    
    successResponse(res, mentors[0]);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.getMentorDetails = async (req, res) => {
  try {
    const mentorId = req.params.id;
    const [mentor] = await db.query(`
      SELECT u.id, u.full_name, u.email, u.status,
             mp.job_title, mp.company, mp.years_of_experience, 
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