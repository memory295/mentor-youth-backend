const db = require('../config/database');

class User {
  static async create({ email, password_hash, full_name, role, status = 'pending' }) {
    try {
      const [result] = await db.query(
        'INSERT INTO users (email, password_hash, full_name, role, status) VALUES (?, ?, ?, ?, ?)',
        [email, password_hash, full_name, role, status]
      );
      return this.findById(result.insertId);
    } catch (error) {
      console.error('Error creating user:', error);
      throw new Error('Failed to create user');
    }
  }

  static async findById(id) {
    try {
      const [users] = await db.query('SELECT * FROM users WHERE id = ?', [id]);
      return users[0] || null;
    } catch (error) {
      console.error('Error finding user by ID:', error);
      return null;
    }
  }

  static async findByEmail(email) {
    try {
      const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
      return users[0] || null;
    } catch (error) {
      console.error('Error finding user by email:', error);
      return null;
    }
  }

  static async findAll({
    where = {},
    limit = 100,
    offset = 0,
    orderBy = 'created_at',
    orderDirection = 'DESC'
  } = {}) {
    try {
      let query = 'SELECT id, email, full_name, role, status, created_at, updated_at FROM users';
      const conditions = [];
      const params = [];

      for (const [key, value] of Object.entries(where)) {
        conditions.push(`${key} = ?`);
        params.push(value);
      }

      if (conditions.length) {
        query += ' WHERE ' + conditions.join(' AND ');
      }

      query += ` ORDER BY ${orderBy} ${orderDirection} LIMIT ? OFFSET ?`;
      params.push(limit, offset);

      const [users] = await db.query(query, params);
      return users;
    } catch (error) {
      console.error('Error finding users:', error);
      return [];
    }
  }

  static async update(id, updates) {
    try {
      const fields = [];
      const values = [];

      for (const [key, value] of Object.entries(updates)) {
        fields.push(`${key} = ?`);
        values.push(value);
      }

      if (fields.length) {
        const setClause = fields.join(', ');
        await db.query(
          `UPDATE users SET ${setClause} WHERE id = ?`,
          [...values, id]
        );
      }

      return this.findById(id);
    } catch (error) {
      console.error('Error updating user:', error);
      throw new Error('Failed to update user');
    }
  }

  static async delete(id) {
    try {
      await db.query('DELETE FROM users WHERE id = ?', [id]);
      return true;
    } catch (error) {
      console.error('Error deleting user:', error);
      return false;
    }
  }

  static async count(where = {}) {
  let query = 'SELECT COUNT(*) as count FROM users';
  const conditions = [];
  const params = [];

  // Fix: Properly handle where conditions
  if (typeof where === 'string') {
    // Handle simple role counts
    query += ' WHERE role = ?';
    params.push(where);
  } else {
    // Handle object conditions
    for (const [key, value] of Object.entries(where)) {
      conditions.push(`${key} = ?`);
      params.push(value);
    }

    if (conditions.length) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
  }

  const [result] = await db.query(query, params);
  return result[0]?.count || 0;
}

  // Improved dashboard stats method with error handling
  static async getDashboardStats() {
    try {
      const [results] = await db.query(`
        SELECT 
          (SELECT COUNT(*) FROM users) as totalUsers,
          (SELECT COUNT(*) FROM users WHERE role = 'mentor') as mentors,
          (SELECT COUNT(*) FROM users WHERE role = 'mentee') as mentees,
          (SELECT COUNT(*) FROM users WHERE status = 'pending') as pendingUsers,
          (SELECT COUNT(*) FROM projects) as totalProjects,
          (SELECT COUNT(*) FROM projects WHERE status = 'active') as activeProjects
      `);
      return results[0] || {};
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      return {
        totalUsers: 0,
        mentors: 0,
        mentees: 0,
        pendingUsers: 0,
        totalProjects: 0,
        activeProjects: 0
      };
    }
  }

  // More robust countByRole method
  static async countByRole(role) {
    try {
      const [rows] = await db.query(
        'SELECT COUNT(*) AS count FROM users WHERE role = ?', 
        [role]
      );
      return rows[0]?.count || 0;
    } catch (error) {
      console.error(`Error counting users by role ${role}:`, error);
      return 0;
    }
  }

  static async getPendingApprovals(limit = 5) {
    const [users] = await db.query(`
      SELECT id, full_name, email, role, created_at 
      FROM users 
      WHERE status = 'pending'
      ORDER BY created_at DESC
      LIMIT ?
    `, [limit]);
    return users;
  }

  static async getRecentActivity(limit = 5) {
    const [users] = await db.query(`
      SELECT id, full_name as user, role, updated_at as time
      FROM users
      ORDER BY updated_at DESC
      LIMIT ?
    `, [limit]);
    
    return users.map(user => ({
      ...user,
      action: "updated their profile",
      time: user.time
    }));
  }

  static async getUsersByStatus(status, limit = 100, offset = 0) {
    const [users] = await db.query(`
      SELECT id, full_name, email, role, created_at
      FROM users
      WHERE status = ?
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `, [status, limit, offset]);
    return users;
  }

  static async searchUsers(searchTerm, limit = 50) {
    const [users] = await db.query(`
      SELECT id, full_name, email, role, status, created_at
      FROM users
      WHERE full_name LIKE ? OR email LIKE ?
      ORDER BY created_at DESC
      LIMIT ?
    `, [`%${searchTerm}%`, `%${searchTerm}%`, limit]);
    return users;
  }

  // Additional utility methods
  static async changeStatus(id, status) {
    await db.query(
      'UPDATE users SET status = ? WHERE id = ?',
      [status, id]
    );
    return this.findById(id);
  }

  static async getRolesDistribution() {
    const [results] = await db.query(`
      SELECT role, COUNT(*) as count 
      FROM users 
      GROUP BY role
    `);
    return results;
  }
}

  // ... keep your other methods as they are ...


module.exports = User;