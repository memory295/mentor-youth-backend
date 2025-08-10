const db = require('../config/database');

class Mentorship {
  static async create({ mentor_id, mentee_id, status = 'pending' }) {
    const [result] = await db.query(
      'INSERT INTO mentorships (mentor_id, mentee_id, status) VALUES (?, ?, ?)',
      [mentor_id, mentee_id, status]
    );
    return this.findById(result.insertId);
  }

  static async findById(id) {
    const [mentorships] = await db.query(
      `SELECT m.*, mentor.full_name as mentor_name, mentee.full_name as mentee_name 
       FROM mentorships m
       JOIN users mentor ON m.mentor_id = mentor.id
       JOIN users mentee ON m.mentee_id = mentee.id
       WHERE m.id = ?`,
      [id]
    );
    return mentorships[0];
  }

  static async findByMentor(mentorId) {
    const [mentorships] = await db.query(
      `SELECT m.*, mentee.full_name as mentee_name, mentee.email as mentee_email
       FROM mentorships m
       JOIN users mentee ON m.mentee_id = mentee.id
       WHERE m.mentor_id = ?`,
      [mentorId]
    );
    return mentorships;
  }

  static async findByMentee(menteeId) {
    const [mentorships] = await db.query(
      `SELECT m.*, mentor.full_name as mentor_name, mentor.email as mentor_email
       FROM mentorships m
       JOIN users mentor ON m.mentor_id = mentor.id
       WHERE m.mentee_id = ?`,
      [menteeId]
    );
    return mentorships;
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
        `UPDATE mentorships SET ${fields.join(', ')} WHERE id = ?`,
        [...values, id]
      );
    }

    return this.findById(id);
  }

  static async delete(id) {
    await db.query('DELETE FROM mentorships WHERE id = ?', [id]);
  }

  static async exists(mentorId, menteeId) {
    const [mentorships] = await db.query(
      'SELECT * FROM mentorships WHERE mentor_id = ? AND mentee_id = ?',
      [mentorId, menteeId]
    );
    return mentorships.length > 0;
  }
}

module.exports = Mentorship;