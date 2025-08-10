const db = require('../config/database');

class MenteeProfile {
  static async create(userId, fullName) {
    try {
      const [result] = await db.query(
        `INSERT INTO mentee_profiles (user_id, full_name) VALUES (?, ?)`,
        [userId, fullName || null]
      );
      const [profile] = await db.query(
        `SELECT * FROM mentee_profiles WHERE user_id = ?`,
        [userId]
      );
      console.log('Mentee profile created:', { userId, profile: profile[0] });
      return profile[0];
    } catch (err) {
      console.error('Error creating mentee profile:', {
        message: err.message,
        stack: err.stack,
        userId,
        fullName
      });
      throw err;
    }
  }

  static async findByUserId(userId) {
    try {
      const [profile] = await db.query(
        `SELECT * FROM mentee_profiles WHERE user_id = ?`,
        [userId]
      );
      console.log('Mentee profile fetched:', { userId, profile: profile[0] || null });
      return profile[0] || null;
    } catch (err) {
      console.error('Error fetching mentee profile:', {
        message: err.message,
        stack: err.stack,
        userId
      });
      throw err;
    }
  }
}

module.exports = MenteeProfile;