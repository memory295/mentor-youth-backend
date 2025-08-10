// mentor-youth-linkup/backend/routes/mentee-profile.js
const express = require('express');
const router = express.Router();
const db = require('../config/database');
const auth = require('../middlewares/auth');
const { successResponse, errorResponse } = require('../utils/responses');
const { query, validationResult } = require('express-validator');

// Updated mentee-profile.js
router.get('/profile', auth, async (req, res) => {
  try {
    // Add validation for req.user
    if (!req.user || !req.user.id) {
      console.error('No user in request:', req.user);
      return errorResponse(res, 'Authentication required', 401);
    }

    const userId = req.user.id;
    console.log('Fetching profile for user:', userId); // Debug log
    
    const [profile] = await db.query(
      `SELECT 
        full_name, 
        current_education,
        graduation_year
      FROM mentee_profiles 
      WHERE user_id = ?`,
      [userId]
    );


      if (!profile || profile.length === 0) {
        return successResponse(res, { 
          completed: false,
          exists: false,
          message: 'Profile not found'
        });
      }

      const profileData = profile[0];
      const completed = (
        profileData.full_name && 
        profileData.current_education && 
        profileData.graduation_year
      );
      
      // Prepare response based on detailed flag
      const response = {
        completed,
        exists: true,
        profile: {
          full_name: profileData.full_name,
          current_education: profileData.current_education,
          graduation_year: profileData.graduation_year
        },
        missingFields: completed ? [] : [
          ...(!profileData.full_name ? ['full_name'] : []),
          ...(!profileData.current_education ? ['current_education'] : []),
          ...(!profileData.graduation_year ? ['graduation_year'] : [])
        ]
      };

      // Add detailed fields if requested
      if (detailed) {
        response.profile = {
          ...response.profile,
          interests: profileData.interests,
          goals: profileData.goals,
          preferred_communication: profileData.preferred_communication,
          availability: profileData.availability
        };
      }
      
      successResponse(res, response);
      
    }  catch (error) {
    console.error('Full profile error:', {
      error: error.message,
      stack: error.stack,
      userId: req.user?.id,
      headers: req.headers
    });
    errorResponse(res, 'Profile check failed', 500);
  }}
  
);

module.exports = router;