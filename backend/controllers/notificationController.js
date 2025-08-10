const Notification = require('../models/Notification');
const { successResponse, errorResponse } = require('../utils/responses');

exports.getNotifications = async (req, res) => {
  try {
    const { unread = false, limit = 20, page = 1 } = req.query;
    const offset = (page - 1) * limit;

    const notifications = await Notification.findByUser(req.user.id, {
      unread: unread === 'true',
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    const unreadCount = await Notification.countUnread(req.user.id);

    successResponse(res, {
      notifications,
      unreadCount,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit)
      }
    });
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.markAsRead = async (req, res) => {
  try {
    const { id } = req.params;

    if (id) {
      await Notification.markAsRead(id, req.user.id);
    } else {
      await Notification.markAllAsRead(req.user.id);
    }

    successResponse(res, { message: 'Notification(s) marked as read' });
  } catch (err) {
    errorResponse(res, err.message);
  }
}; 

exports.markAllAsRead = async (req, res) => {
  try {
    await Notification.markAllAsRead(req.user.id);
    successResponse(res, { message: 'All notifications marked as read' });
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.deleteNotification = async (req, res) => {
  try {
    const { id } = req.params;

    await Notification.delete(id, req.user.id);

    successResponse(res, { message: 'Notification deleted' });
  } catch (err) {
    errorResponse(res, err.message);
  }
};