const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const mentorshipController = require('../controllers/mentorshipController');

// Get all mentorships (filtered by user role)
router.get('/', auth, mentorshipController.getAllMentorships);

// Update mentorship status
router.put('/:id', auth, mentorshipController.updateMentorshipStatus);

// End/delete mentorship
router.delete('/:id', auth, mentorshipController.deleteMentorship);

module.exports = router;