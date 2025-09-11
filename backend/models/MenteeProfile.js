const db = require('../config/database');

class MenteeProfile {
  static async create(userId) {
    await db.query(
      'INSERT INTO mentee_profiles (user_id) VALUES (?)',
      [userId]
    );
    return this.findByUserId(userId);
  }

  static async findByUserId(userId) {
    const [profiles] = await db.promise().query(`
      SELECT 
        mp.*,
        u.full_name,
        u.email
      FROM mentee_profiles mp
      JOIN users u ON mp.user_id = u.id
      WHERE mp.user_id = ?
    `, [userId]);
    return profiles[0];
  }

  static async update(userId, updates) {
    // Whitelist fields and map camelCase to DB columns
    const allowedFields = {
      fullName: 'full_name',
      current_education: 'current_education',
      graduation_year: 'graduation_year',
      interests: 'interests',
      goals: 'goals',
      preferredCommunication: 'preferred_communication',
      availability: 'availability',
      timezone: 'timezone',
      linkedin: 'linkedin_url',
      github: 'github_url',
      portfolio: 'portfolio_url'
    };

    const fields = [];
    const values = [];

    for (const [key, value] of Object.entries(updates)) {
      if (value !== undefined && allowedFields[key]) {
        fields.push(`${allowedFields[key]} = ?`);
        values.push(value);
      }
    }

    if (fields.length === 0) {
      throw new Error('No valid fields to update');
    }

    // Add updated_at timestamp
    fields.push(`updated_at = CURRENT_TIMESTAMP`);

    await db.query(
      `UPDATE mentee_profiles SET ${fields.join(', ')} WHERE user_id = ?`,
      [...values, userId]
    );

    return this.findByUserId(userId);
  }

  static async delete(userId) {
    await db.query('DELETE FROM mentee_profiles WHERE user_id = ?', [userId]);
  }

  static async getWithUserDetails(userId) {
    const [profiles] = await db.query(
      `SELECT mp.*, u.email, u.full_name, u.role, u.status 
       FROM mentee_profiles mp
       JOIN users u ON mp.user_id = u.id
       WHERE mp.user_id = ?`,
      [userId]
    );
    return profiles[0];
  }

  static async getAllWithUserDetails() {
    try {
      const [profiles] = await db.query(
        `SELECT 
          mp.*,
          u.email, 
          u.full_name, 
          u.profile_picture,
          u.role, 
          u.status 
         FROM mentee_profiles mp
         JOIN users u ON mp.user_id = u.id
         WHERE u.status = 'active'
         ORDER BY mp.created_at DESC`
      );
      return profiles;
    } catch (err) {
      // Gracefully handle missing table error (ER_NO_SUCH_TABLE)
      if (err.code === 'ER_NO_SUCH_TABLE') {
        console.warn('mentee_profiles table missing; returning empty mentee list');
        return [];
      }
      throw err;
    }
  }
}

module.exports = MenteeProfile;
