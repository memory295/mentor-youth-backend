const db = require('../config/database');

class Notification {
  static async create({ user_id, title, message, link = null }) {
    const [result] = await db.query(
      'INSERT INTO notifications (user_id, title, message, link) VALUES (?, ?, ?, ?)',
      [user_id, title, message, link]
    );
    return this.findById(result.insertId);
  }

  static async findById(id) {
    const [notifications] = await db.query(
      'SELECT * FROM notifications WHERE id = ?',
      [id]
    );
    return notifications[0];
  }

  static async findByUser(userId, { unread = false, limit = 20, offset = 0 } = {}) {
    let query = 'SELECT * FROM notifications WHERE user_id = ?';
    const params = [userId];

    if (unread) {
      query += ' AND is_read = FALSE';
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(limit, offset);

    const [notifications] = await db.query(query, params);
    return notifications;
  }

  static async markAsRead(id, userId) {
    await db.query(
      'UPDATE notifications SET is_read = TRUE WHERE id = ? AND user_id = ?',
      [id, userId]
    );
  }

  static async markAllAsRead(userId) {
    await db.query(
      'UPDATE notifications SET is_read = TRUE WHERE user_id = ? AND is_read = FALSE',
      [userId]
    );
  }

  static async countUnread(userId) {
    const [result] = await db.query(
      'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = FALSE',
      [userId]
    );
    return result[0].count;
  }

  static async delete(id, userId) {
    await db.query(
      'DELETE FROM notifications WHERE id = ? AND user_id = ?',
      [id, userId]
    );
  }
}

module.exports = Notification;