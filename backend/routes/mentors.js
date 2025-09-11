const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const mentorController = require('../controllers/mentorController');
const db = require('../config/database');
const MentorProfile = require('../models/MentorProfile');

// Get all mentors (active only) - public route
router.get('/', mentorController.getAllMentorsForMentees);

// Get mentor dashboard data
router.get('/dashboard', auth, mentorController.getDashboardData);

// Get mentor details
router.get('/:id', auth, mentorController.getMentorDetails);

// Request mentorship with a mentor
router.post('/:id/request', auth, mentorController.requestMentorship);

// Get mentor's mentees (for mentor dashboard)
router.get('/:id/mentees', auth, mentorController.getMentorMentees);

// Check mentor profile completion status
router.get('/profile/status', auth, async (req, res) => {
  try {
    const profile = await MentorProfile.findByUserId(req.auth.user.id);
    
    if (!profile) {
      return res.json({ completed: false });
    }

    const completed = profile.field_of_expertise && profile.company;
    res.json({ completed });
  } catch (error) {
    console.error('Profile check error:', error);
    res.status(500).json({ 
      error: 'Failed to check profile status',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Mentor onboarding endpoint - updated version
router.post('/onboard', auth.allowPendingForOnboarding, async (req, res) => {
  try {
    // Validate required fields - accept both jobTitle and field_of_expertise for compatibility
    const jobTitle = req.body.jobTitle || req.body.field_of_expertise;
    const requiredFields = ['fullName', 'company', 'yearsOfExperience'];
    const missingFields = requiredFields.filter(field => !req.body[field]);
    
    if (!jobTitle) {
      missingFields.push('jobTitle or field_of_expertise');
    }
    
    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        error: `Missing required fields: ${missingFields.join(', ')}`,
        missingFields
      });
    }

    const {
      fullName,
      company,
      yearsOfExperience,
      skills = '',
      linkedIn = '',
      github = '',
      availability = '',
      bio = ''
    } = req.body;

    // Use jobTitle as field_of_expertise for database storage
    const field_of_expertise = jobTitle;

    // Process skills
    const skillsArray = skills.split(',').map(s => s.trim()).filter(s => s);

    // Start transaction
    const connection = await db.getConnection();
    await connection.beginTransaction();

    try {
      // Save/update mentor profile
      const [result] = await connection.query(`
        INSERT INTO mentor_profiles (
          user_id,
          full_name,
          field_of_expertise,
          company,
          years_of_experience,
          skills,
          linkedin_url,
          github_url,
          availability,
          bio,
          is_profile_complete,
          approval_status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON DUPLICATE KEY UPDATE
          full_name = VALUES(full_name),
          field_of_expertise = VALUES(field_of_expertise),
          company = VALUES(company),
          years_of_experience = VALUES(years_of_experience),
          skills = VALUES(skills),
          linkedin_url = VALUES(linkedin_url),
          github_url = VALUES(github_url),
          availability = VALUES(availability),
          bio = VALUES(bio),
          is_profile_complete = VALUES(is_profile_complete),
          approval_status = VALUES(approval_status),
          updated_at = NOW()
      `, [
        req.auth.user.id,
        fullName,
        field_of_expertise,
        company,
        Number(yearsOfExperience),
        JSON.stringify(skillsArray),
        linkedIn || null,
        github || null,
        availability,
        bio,
        true,       // Profile is complete
        'pending'   // Approval status
      ]);

      // Update user's profile completion status without changing account status
      await connection.query(
        'UPDATE users SET profile_complete = ? WHERE id = ?',
        [true, req.auth.user.id]
      );

      await connection.commit();

      res.status(201).json({ 
        success: true,
        message: 'Profile submitted for admin approval',
        data: {
          profileId: result.insertId,
          redirectTo: '/waiting-approval',
          approvalStatus: 'pending'
        }
      });

    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error('Onboarding error:', error);
    
    const errorResponse = {
      success: false,
      error: 'Failed to save profile',
      code: 'ONBOARDING_FAILED'
    };

    if (process.env.NODE_ENV === 'development') {
      errorResponse.details = error.message;
      errorResponse.stack = error.stack;
    }

    res.status(500).json(errorResponse);
  }
});

// Waiting approval status check
router.get('/waiting/status', auth, async (req, res) => {
  try {
    const user = await User.findById(req.auth.user.id);
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({
      status: user.status,
      isApproved: user.status === 'active',
      lastChecked: new Date().toISOString()
    });
  } catch (error) {
    console.error('Status check error:', error);
    res.status(500).json({ 
      error: 'Failed to check approval status',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;