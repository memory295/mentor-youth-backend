const Event = require('../models/Event');
const { successResponse, errorResponse } = require('../utils/responses');

async function createEvent(req, res) {
  try {
    const { title, description, location, start_time, end_time, required_people } = req.body;

    // Enhanced validation with more specific error messages
    if (!title) return errorResponse(res, 'Event title is required', 400);
    if (!location) return errorResponse(res, 'Event location is required', 400);
    if (!start_time) return errorResponse(res, 'Start time is required', 400);
    if (!end_time) return errorResponse(res, 'End time is required', 400);
    if (required_people === undefined) return errorResponse(res, 'Required people count is required', 400);

    // Validate and parse dates
    const startDate = new Date(start_time);
    const endDate = new Date(end_time);
    
    if (isNaN(startDate.getTime())) {
      return errorResponse(res, `Invalid start_time format. Please use ISO format (YYYY-MM-DDTHH:MM:SS)`, 400);
    }
    
    if (isNaN(endDate.getTime())) {
      return errorResponse(res, `Invalid end_time format. Please use ISO format (YYYY-MM-DDTHH:MM:SS)`, 400);
    }

    // Validate time logic
    if (startDate >= endDate) {
      return errorResponse(res, 'End time must be after start time', 400);
    }

    if (typeof required_people !== 'number' || required_people < 1) {
      return errorResponse(res, 'Required people must be a positive number', 400);
    }

    // Format dates for MySQL
    const formatForMySQL = (date) => {
      return date.toISOString().slice(0, 19).replace('T', ' ');
    };

    const event = await Event.create({
      title,
      description: description || null,
      location,
      start_time: formatForMySQL(startDate),
      end_time: formatForMySQL(endDate),
      required_people: parseInt(required_people)
    });

    return successResponse(res, {
      id: event.id,
      title: event.title,
      description: event.description,
      location: event.location,
      start_time: event.start_time,
      end_time: event.end_time,
      required_people: event.required_people,
      created_at: event.created_at
    }, 201);

  } catch (err) {
    console.error('Event Creation Error:', {
      error: {
        message: err.message,
        stack: err.stack,
        ...(err.sqlMessage && { sqlMessage: err.sqlMessage }),
        ...(err.sql && { sql: err.sql })
      },
      requestBody: req.body
    });

    const errorMessage = err.sqlMessage 
      ? `Database error: ${err.sqlMessage}`
      : `Failed to create event: ${err.message}`;

    return errorResponse(res, {
      message: errorMessage,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    }, 400);
  }
}

async function getEvents(req, res) {
  try {
    const upcoming = req.query.upcoming === 'true';
    const limit = parseInt(req.query.limit) || 10;
    const page = parseInt(req.query.page) || 1;
    const offset = (page - 1) * limit;

    const events = await Event.findAll({ upcoming, limit, offset });
    const total = await Event.count();

    successResponse(res, {
      events,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (err) {
    errorResponse(res, err.message);
  }
}

async function getEventDetails(req, res) {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return notFoundResponse(res, 'Event not found');
    }

    const isRegistered = req.user
      ? await Event.isRegistered(req.params.id, req.user.id)
      : false;

    successResponse(res, { ...event, isRegistered });
  } catch (err) {
    errorResponse(res, err.message);
  }
}

async function registerForEvent(req, res) {
  try {
    const eventId = req.params.id;

    const event = await Event.findById(eventId);
    if (!event) {
      return notFoundResponse(res, 'Event not found');
    }

    const isRegistered = await Event.isRegistered(eventId, req.user.id);
    if (isRegistered) {
      return errorResponse(res, 'Already registered for this event', 400);
    }

    await Event.registerParticipant(eventId, req.user.id);

    successResponse(res, { message: 'Successfully registered for event' });
  } catch (err) {
    errorResponse(res, err.message);
  }
}

async function unregisterFromEvent(req, res) {
  try {
    const eventId = req.params.id;

    const event = await Event.findById(eventId);
    if (!event) {
      return notFoundResponse(res, 'Event not found');
    }

    const isRegistered = await Event.isRegistered(eventId, req.user.id);
    if (!isRegistered) {
      return errorResponse(res, 'Not registered for this event', 400);
    }

    await Event.unregisterParticipant(eventId, req.user.id);

    successResponse(res, { message: 'Successfully unregistered from event' });
  } catch (err) {
    errorResponse(res, err.message);
  }
}

async function getEventParticipants(req, res) {
  try {
    const eventId = req.params.id;

    const event = await Event.findById(eventId);
    if (!event) {
      return notFoundResponse(res, 'Event not found');
    }

    if (req.user.role !== 'admin' && event.organizer_id !== req.user.id) {
      return forbiddenResponse(res);
    }

    const participants = await Event.getParticipants(eventId);

    successResponse(res, participants);
  } catch (err) {
    errorResponse(res, err.message);
  }
}

// Export all handlers
module.exports = {
  createEvent,
  getEvents,
  getEventDetails,
  registerForEvent,
  unregisterFromEvent,
  getEventParticipants
};
