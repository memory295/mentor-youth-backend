const db = require('../config/database');

class Session {
  static async count(where = {}) {
    let query = 'SELECT COUNT(*) as count FROM sessions';
    const conditions = [];
    const params = [];

    for (const [key, value] of Object.entries(where)) {
      conditions.push(`${key} = ?`);
      params.push(value);
    }

    if (conditions.length) {
      query += ' WHERE ' + conditions.join(' AND ');
    }

    const [result] = await db.query(query, params);
    return result[0]?.count || 0;
  }

  // Add other session-related methods as needed
  static async getRecentSessions(limit = 5) {
    const [sessions] = await db.query(`
      SELECT * FROM sessions 
      ORDER BY created_at DESC 
      LIMIT ?
    `, [limit]);
    return sessions;
  }
}

module.exports = Session;