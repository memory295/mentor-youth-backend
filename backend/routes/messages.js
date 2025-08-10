const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const messageController = require('../controllers/messageController');

// Send message
router.post('/', auth, messageController.sendMessage);

// Get all conversations
router.get('/conversations', auth, messageController.getConversations);

// Get messages with a specific user
router.get('/user/:userId', auth, messageController.getMessages);

// Mark messages as read
router.put('/read', auth, messageController.markMessagesAsRead);

module.exports = router;