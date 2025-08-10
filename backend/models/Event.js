const db = require("../config/database");

class Event {
  // In your Event model's create method, change to:
 static async create({
    title,
    description,
    start_time,
    end_time,
    location,
    required_people,
  }) {
    try {
      // Validate required fields
      if (!title || !start_time || !end_time || !location || required_people === undefined) {
        throw new Error('Missing required fields');
      }

      // Convert to MySQL datetime format
      const formatForMySQL = (dateString) => {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) {
          throw new Error('Invalid date format');
        }
        return date.toISOString().slice(0, 19).replace('T', ' ');
      };

      const [result] = await db.query(
        `INSERT INTO events 
        (title, description, start_time, end_time, location, required_people, created_at) 
        VALUES (?, ?, ?, ?, ?, ?, NOW())`,
        [
          title,
          description || null,
          formatForMySQL(start_time),
          formatForMySQL(end_time),
          location,
          parseInt(required_people) || 1
        ]
      );

      if (!result.insertId) {
        throw new Error('Failed to create event');
      }

      return await this.findById(result.insertId);
    } catch (err) {
      console.error("Event Model Create Error:", {
        error: {
          message: err.message,
          stack: err.stack,
          ...(err.sqlMessage && { sqlMessage: err.sqlMessage }),
          ...(err.sql && { sql: err.sql })
        },
        params: { title, description, start_time, end_time, location, required_people }
      });
      throw err;
    }
  }


  static async findById(id) {
    const [events] = await db.query(`SELECT * FROM events WHERE id = ?`, [id]);
    return events[0];
  }

  static async findAll({ upcoming = false, limit = 100, offset = 0 } = {}) {
    let query = `SELECT * FROM events`;
    const params = [];

    if (upcoming) {
      query += " WHERE start_time > NOW()"; // Changed from 'date' to 'start_time'
    }

    query += " ORDER BY start_time LIMIT ? OFFSET ?"; // Changed from 'date' to 'start_time'
    params.push(limit, offset);

    const [events] = await db.query(query, params);
    return events;
  }

  static async update(id, updates) {
    const fields = [];
    const values = [];

    for (const [key, value] of Object.entries(updates)) {
      fields.push(`${key} = ?`);
      values.push(value);
    }

    if (fields.length) {
      await db.query(`UPDATE events SET ${fields.join(", ")} WHERE id = ?`, [
        ...values,
        id,
      ]);
    }

    return this.findById(id);
  }

  static async delete(id) {
    await db.query("DELETE FROM events WHERE id = ?", [id]);
  }

  static async registerParticipant(eventId, userId) {
    await db.query(
      "INSERT INTO event_participants (event_id, user_id) VALUES (?, ?)",
      [eventId, userId]
    );
  }

  static async unregisterParticipant(eventId, userId) {
    await db.query(
      "DELETE FROM event_participants WHERE event_id = ? AND user_id = ?",
      [eventId, userId]
    );
  }

  static async isRegistered(eventId, userId) {
    const [participants] = await db.query(
      "SELECT * FROM event_participants WHERE event_id = ? AND user_id = ?",
      [eventId, userId]
    );
    return participants.length > 0;
  }

  static async getParticipants(eventId) {
    const [participants] = await db.query(
      `SELECT u.id, u.full_name, u.email, ep.registered_at
       FROM event_participants ep
       JOIN users u ON ep.user_id = u.id
       WHERE ep.event_id = ?`,
      [eventId]
    );
    return participants;
  }

  static async countParticipants(eventId) {
    const [result] = await db.query(
      "SELECT COUNT(*) as count FROM event_participants WHERE event_id = ?",
      [eventId]
    );
    return result[0].count;
  }
}

module.exports = Event;
