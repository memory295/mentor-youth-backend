const Message = require('../models/Message');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { successResponse, errorResponse, notFoundResponse, forbiddenResponse } = require('../utils/responses');

exports.sendMessage = async (req, res) => {
  try {
    const { receiver_id, content } = req.body;
    const sender_id = req.user.id;

    // Check if receiver exists
    const receiver = await User.findById(receiver_id);
    if (!receiver) {
      return notFoundResponse(res, 'User not found');
    }

    // Create message
    const message = await Message.create({
      sender_id,
      receiver_id,
      content
    });

    // Create notification
    await Notification.create({
      user_id: receiver_id,
      title: 'New Message',
      message: `You have a new message from ${req.user.full_name}`,
      link: `/messages/${message.id}`
    });

    successResponse(res, message, 201);
  } catch (err) {
    errorResponse(res, err.message);
  }
}; 

exports.markMessagesAsRead = async (req, res) => {
  try {
    const { sender_id } = req.body; // Assuming you send the sender's ID in the request
    
    // Mark all messages from this sender as read
    const updatedCount = await Message.markAsRead(sender_id, req.user.id);
    
    successResponse(res, { 
      message: 'Messages marked as read',
      count: updatedCount 
    });
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.getConversations = async (req, res) => {
  try {
    const conversations = await Message.getConversations(req.user.id);
    successResponse(res, conversations);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.getMessages = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    // Check if other user exists
    const user = await User.findById(user_id);
    if (!user) {
      return notFoundResponse(res, 'User not found');
    }

    // Get messages
    const messages = await Message.findConversation(
      req.user.id,
      user_id,
      parseInt(limit),
      parseInt(offset)
    );

    // Mark messages as read
    await Message.markAsRead(user_id, req.user.id);

    successResponse(res, messages);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.getUnreadCount = async (req, res) => {
  try {
    const count = await Message.countUnread(req.user.id);
    successResponse(res, { count });
  } catch (err) {
    errorResponse(res, err.message);
  }
};