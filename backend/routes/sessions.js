const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const sessionController = require('../controllers/sessionController');

// Schedule session
router.post('/', auth, sessionController.scheduleSession);

// Get all sessions (filtered by user role)
router.get('/', auth, sessionController.getSessions);

// Get session details
router.get('/:id', auth, sessionController.getSessionDetails);

// Update session
router.put('/:id', auth, sessionController.updateSession);

// Delete session
router.delete('/:id', auth, sessionController.cancelSession);

module.exports = router;