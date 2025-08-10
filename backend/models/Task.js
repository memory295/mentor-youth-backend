const db = require('../config/database');

class Task {
  static async create({ project_id, title, description, assigned_to, due_date, status = 'todo' }) {
    const [result] = await db.query(
      'INSERT INTO tasks (project_id, title, description, assigned_to, due_date, status) VALUES (?, ?, ?, ?, ?, ?)',
      [project_id, title, description, assigned_to, due_date, status]
    );
    return this.findById(result.insertId);
  }

  static async findById(id) {
    const [tasks] = await db.query(
      `SELECT t.*, u.full_name as assigned_to_name 
       FROM tasks t
       LEFT JOIN users u ON t.assigned_to = u.id
       WHERE t.id = ?`,
      [id]
    );
    return tasks[0];
  }

  static async findByProject(projectId) {
    const [tasks] = await db.query(
      `SELECT t.*, u.full_name as assigned_to_name 
       FROM tasks t
       LEFT JOIN users u ON t.assigned_to = u.id
       WHERE t.project_id = ?
       ORDER BY t.status, t.due_date`,
      [projectId]
    );
    return tasks;
  }

  static async findByAssignee(userId) {
    const [tasks] = await db.query(
      `SELECT t.*, p.title as project_title 
       FROM tasks t
       JOIN projects p ON t.project_id = p.id
       WHERE t.assigned_to = ?`,
      [userId]
    );
    return tasks;
  }

  static async update(id, updates) {
    const fields = [];
    const values = [];

    for (const [key, value] of Object.entries(updates)) {
      fields.push(`${key} = ?`);
      values.push(value);
    }

    if (fields.length) {
      await db.query(
        `UPDATE tasks SET ${fields.join(', ')} WHERE id = ?`,
        [...values, id]
      );
    }

    return this.findById(id);
  }

  static async delete(id) {
    await db.query('DELETE FROM tasks WHERE id = ?', [id]);
  }

  static async countByStatus(projectId) {
    const [result] = await db.query(
      `SELECT status, COUNT(*) as count 
       FROM tasks 
       WHERE project_id = ?
       GROUP BY status`,
      [projectId]
    );
    return result;
  }
}

module.exports = Task;