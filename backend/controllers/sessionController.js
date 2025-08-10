const Session = require('../models/Session');
const Mentorship = require('../models/Mentorship');
const Notification = require('../models/Notification');
const { successResponse, errorResponse, notFoundResponse, forbiddenResponse } = require('../utils/responses');

exports.scheduleSession = async (req, res) => {
  try {
    const { mentorship_id, title, description, scheduled_time, duration_minutes } = req.body;

    // Get mentorship
    const mentorship = await Mentorship.findById(mentorship_id);
    if (!mentorship) {
      return notFoundResponse(res, 'Mentorship not found');
    }

    // Check if user is part of this mentorship
    if (
      req.user.role !== 'admin' && 
      mentorship.mentor_id !== req.user.id && 
      mentorship.mentee_id !== req.user.id
    ) {
      return forbiddenResponse(res);
    }

    // Create session
    const session = await Session.create({
      mentorship_id,
      title,
      description,
      scheduled_time,
      duration_minutes
    });

    // Generate meeting link (in a real app, integrate with Zoom/Google Meet API)
    const meeting_link = `https://meet.example.com/${session.id}`;
    await Session.update(session.id, { meeting_link });

    // Notify the other participant
    const otherUserId = mentorship.mentor_id === req.user.id 
      ? mentorship.mentee_id 
      : mentorship.mentor_id;

    await Notification.create({
      user_id: otherUserId,
      title: 'New Session Scheduled',
      message: `A new session "${title}" has been scheduled`,
      link: `/sessions/${session.id}`
    });

    successResponse(res, { ...session, meeting_link }, 201);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.getSessions = async (req, res) => {
  try {
    let sessions;
    
    if (req.user.role === 'mentor') {
      sessions = await Session.findByUser(req.user.id, 'mentor');
    } else if (req.user.role === 'mentee') {
      sessions = await Session.findByUser(req.user.id, 'mentee');
    } else {
      // Admin can see all upcoming sessions
      sessions = await Session.findAll({ upcoming: true });
    }

    successResponse(res, sessions);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.getUpcomingSessions = async (req, res) => {
  try {
    let sessions;
    
    if (req.user.role === 'mentor') {
      sessions = await Session.upcomingForUser(req.user.id, 'mentor');
    } else if (req.user.role === 'mentee') {
      sessions = await Session.upcomingForUser(req.user.id, 'mentee');
    } else {
      // Admin can see all upcoming sessions
      sessions = await Session.findAll({ upcoming: true });
    }

    successResponse(res, sessions);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.getSessionDetails = async (req, res) => {
  try {
    const sessionId = req.params.id;

    // Get session
    const session = await Session.findById(sessionId);
    if (!session) {
      return notFoundResponse(res, 'Session not found');
    }

    // Check if user is part of this session or admin
    if (
      req.user.role !== 'admin' && 
      session.mentor_id !== req.user.id && 
      session.mentee_id !== req.user.id
    ) {
      return forbiddenResponse(res);
    }

    successResponse(res, session);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.updateSession = async (req, res) => {
  try {
    const sessionId = req.params.id;
    const updates = req.body;

    // Get session
    const session = await Session.findById(sessionId);
    if (!session) {
      return notFoundResponse(res, 'Session not found');
    }

    // Check if user is part of this session or admin
    if (
      req.user.role !== 'admin' && 
      session.mentor_id !== req.user.id && 
      session.mentee_id !== req.user.id
    ) {
      return forbiddenResponse(res);
    }

    // Update session
    const updatedSession = await Session.update(sessionId, updates);

    // Notify the other participant
    const otherUserId = session.mentor_id === req.user.id 
      ? session.mentee_id 
      : session.mentor_id;

    await Notification.create({
      user_id: otherUserId,
      title: 'Session Updated',
      message: `Session "${session.title}" has been updated`,
      link: `/sessions/${sessionId}`
    });

    successResponse(res, updatedSession);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.cancelSession = async (req, res) => {
  try {
    const sessionId = req.params.id;

    // Get session
    const session = await Session.findById(sessionId);
    if (!session) {
      return notFoundResponse(res, 'Session not found');
    }

    // Check if user is part of this session or admin
    if (
      req.user.role !== 'admin' && 
      session.mentor_id !== req.user.id && 
      session.mentee_id !== req.user.id
    ) {
      return forbiddenResponse(res);
    }

    // Delete session
    await Session.delete(sessionId);

    // Notify the other participant
    const otherUserId = session.mentor_id === req.user.id 
      ? session.mentee_id 
      : session.mentor_id;

    await Notification.create({
      user_id: otherUserId,
      title: 'Session Cancelled',
      message: `Session "${session.title}" has been cancelled`
    });

    successResponse(res, { message: 'Session cancelled successfully' });
  } catch (err) {
    errorResponse(res, err.message);
  }
};