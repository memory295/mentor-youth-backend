const Mentorship = require('../models/Mentorship');
const Notification = require('../models/Notification');
const { successResponse, errorResponse, notFoundResponse, forbiddenResponse } = require('../utils/responses');

exports.getAllMentorships = async (req, res) => {
  try {
    let mentorships;
    
    // Return different data based on user role
    if (req.user.role === 'mentor') {
      mentorships = await Mentorship.findByMentor(req.user.id);
    } else if (req.user.role === 'mentee') {
      mentorships = await Mentorship.findByMentee(req.user.id);
    } else {
      // Admin can see all mentorships
      mentorships = await Mentorship.findAll();
    }

    successResponse(res, mentorships);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.getMentorshipById = async (req, res) => {
  try {
    const mentorship = await Mentorship.findById(req.params.id);
    if (!mentorship) {
      return notFoundResponse(res, 'Mentorship not found');
    }

    // Check if user is part of this mentorship or admin
    if (
      req.user.role !== 'admin' && 
      mentorship.mentor_id !== req.user.id && 
      mentorship.mentee_id !== req.user.id
    ) {
      return forbiddenResponse(res);
    }

    successResponse(res, mentorship);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.updateMentorshipStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // Get mentorship
    const mentorship = await Mentorship.findById(id);
    if (!mentorship) {
      return notFoundResponse(res, 'Mentorship not found');
    }

    // Check if user is the mentor or admin
    if (req.user.role !== 'admin' && mentorship.mentor_id !== req.user.id) {
      return forbiddenResponse(res);
    }

    // Update status
    const updatedMentorship = await Mentorship.update(id, { status });

    // Create notification for the other user
    const otherUserId = mentorship.mentor_id === req.user.id 
      ? mentorship.mentee_id 
      : mentorship.mentor_id;

    await Notification.create({
      user_id: otherUserId,
      title: 'Mentorship Status Updated',
      message: `Mentorship status changed to ${status}`,
      link: `/mentorships/${id}`
    });

    successResponse(res, updatedMentorship);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.deleteMentorship = async (req, res) => {
  try {
    const { id } = req.params;

    // Get mentorship
    const mentorship = await Mentorship.findById(id);
    if (!mentorship) {
      return notFoundResponse(res, 'Mentorship not found');
    }

    // Check if user is part of this mentorship or admin
    if (
      req.user.role !== 'admin' && 
      mentorship.mentor_id !== req.user.id && 
      mentorship.mentee_id !== req.user.id
    ) {
      return forbiddenResponse(res);
    }

    // Delete mentorship
    await Mentorship.delete(id);

    successResponse(res, { message: 'Mentorship deleted successfully' });
  } catch (err) {
    errorResponse(res, err.message);
  }
};