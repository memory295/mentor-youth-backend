const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const { roleCheck } = require('../middlewares/roleCheck');
const eventController = require('../controllers/eventController');

// Create event (admin only)
router.post('/', auth, roleCheck(['admin']), eventController.createEvent);

// Get all events
router.get('/', auth, eventController.getEvents);

// Get event details
router.get('/:id', auth, eventController.getEventDetails);

// Register for event
router.post('/:id/register', auth, eventController.registerForEvent);

// Get event participants (admin/organizer only)
router.get('/:id/participants', auth, eventController.getEventParticipants);

module.exports = router;