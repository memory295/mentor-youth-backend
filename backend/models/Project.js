const db = require('../config/database');

class Project {
  static async count(where = {}) {
    let query = 'SELECT COUNT(*) as count FROM projects';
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

  // Add other project methods as needed
}

module.exports = Project;