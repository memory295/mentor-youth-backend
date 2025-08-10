const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const { roleCheck } = require('../middlewares/roleCheck');
const menteeController = require('../controllers/menteeController');
const db = require('../config/database');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../../uploads/profile-pictures');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, req.params.id + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 }, // 2MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

// Profile picture upload
router.post('/:id/profile-picture', 
  auth,
  upload.single('profile_picture'),
  async (req, res) => {
    try {
      if (req.auth.user.id !== parseInt(req.params.id) && req.auth.user.role !== 'admin') {
        return res.status(403).json({ error: 'Unauthorized to update this profile picture' });
      }

      if (!req.file) {
        return res.status(400).json({ error: 'No file uploaded' });
      }

      const filePath = `/uploads/profile-pictures/${req.file.filename}`;
      
      await db.execute(
        'UPDATE users SET profile_picture = ? WHERE id = ?',
        [filePath, req.params.id]
      );

      res.json({ 
        success: true,
        profile_picture: filePath,
        message: 'Profile picture updated successfully'
      });
    } catch (error) {
      console.error('Error uploading profile picture:', error);
      res.status(500).json({ 
        error: 'Failed to upload profile picture',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      });
    }
  }
);

// ✅ NEW: Update mentee profile after onboarding
router.put('/:id/profile', auth, menteeController.updateMenteeProfile);

// Existing routes
router.get('/dashboard', auth, menteeController.getDashboardData);
router.get('/', auth, roleCheck(['admin', 'mentor']), menteeController.getAllMentees);
router.get('/:id', auth, menteeController.getMenteeDetails);
router.get('/:id/mentors', auth, menteeController.getMenteeMentors);

// Profile completion check
router.get('/profile', auth, async (req, res) => {
  try {
    const userId = req.auth.user.id;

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
      return res.json({ completed: false });
    }

    const profileData = profile[0];
    const completed = (
      profileData.full_name && 
      profileData.current_education && 
      profileData.graduation_year
    );

    res.json({ completed });
  } catch (error) {
    console.error('Profile check error:', error);
    res.status(500).json({ 
      error: 'Failed to check profile status',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Onboard mentee
router.post('/onboard', auth.allowPendingForOnboarding, menteeController.onboardMentee);

module.exports = router;
