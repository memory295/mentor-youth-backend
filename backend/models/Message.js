const db = require('../config/database');

class Message {
  static async create({ sender_id, receiver_id, content }) {
    const [result] = await db.query(
      'INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)',
      [sender_id, receiver_id, content]
    );
    return this.findById(result.insertId);
  }

  static async findById(id) {
    const [messages] = await db.query(
      `SELECT m.*, sender.full_name as sender_name, receiver.full_name as receiver_name
       FROM messages m
       JOIN users sender ON m.sender_id = sender.id
       JOIN users receiver ON m.receiver_id = receiver.id
       WHERE m.id = ?`,
      [id]
    );
    return messages[0];
  }

  static async findConversation(user1Id, user2Id, limit = 50, offset = 0) {
    const [messages] = await db.query(
      `SELECT m.*, sender.full_name as sender_name
       FROM messages m
       JOIN users sender ON m.sender_id = sender.id
       WHERE (m.sender_id = ? AND m.receiver_id = ?)
       OR (m.sender_id = ? AND m.receiver_id = ?)
       ORDER BY m.created_at DESC
       LIMIT ? OFFSET ?`,
      [user1Id, user2Id, user2Id, user1Id, limit, offset]
    );
    return messages.reverse(); // Return in chronological order
  }

  static async markAsRead(senderId, receiverId) {
    await db.query(
      'UPDATE messages SET is_read = TRUE WHERE sender_id = ? AND receiver_id = ? AND is_read = FALSE',
      [senderId, receiverId]
    );
  }

  static async getConversations(userId) {
    const [conversations] = await db.query(
      `SELECT u.id, u.full_name, u.profile_picture, 
              MAX(m.created_at) as last_message_time,
              SUM(CASE WHEN m.is_read = FALSE AND m.receiver_id = ? THEN 1 ELSE 0 END) as unread_count
       FROM users u
       JOIN (
         SELECT sender_id as user_id, created_at, is_read, receiver_id FROM messages WHERE receiver_id = ?
         UNION
         SELECT receiver_id as user_id, created_at, is_read, receiver_id FROM messages WHERE sender_id = ?
       ) m ON u.id = m.user_id
       WHERE u.id != ?
       GROUP BY u.id
       ORDER BY last_message_time DESC`,
      [userId, userId, userId, userId]
    );
    return conversations;
  }

  static async countUnread(userId) {
    const [result] = await db.query(
      'SELECT COUNT(*) as count FROM messages WHERE receiver_id = ? AND is_read = FALSE',
      [userId]
    );
    return result[0].count;
  }
}

module.exports = Message;