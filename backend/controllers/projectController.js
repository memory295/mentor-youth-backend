const Project = require('../models/Project');
const Task = require('../models/Task');
const Notification = require('../models/Notification');
const { successResponse, errorResponse, notFoundResponse, forbiddenResponse } = require('../utils/responses');

exports.createProject = async (req, res) => {
  try {
    const { title, description } = req.body;
    const mentor_id = req.user.id;

    // Create project
    const project = await Project.create({
      title,
      description,
      mentor_id
    });

    successResponse(res, project, 201);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.getAllProjects = async (req, res) => {
  try {
    let projects;
    
    if (req.user.role === 'mentor') {
      projects = await Project.findByMentor(req.user.id);
    } else if (req.user.role === 'mentee') {
      projects = await Project.findByParticipant(req.user.id);
    } else {
      // Admin can see all projects
      projects = await Project.findAll();
    }

    successResponse(res, projects);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.getProjectDetails = async (req, res) => {
  try {
    const projectId = req.params.id;

    // Get project with details
    const project = await Project.findById(projectId);
    if (!project) {
      return notFoundResponse(res, 'Project not found');
    }

    // Check if user has access
    if (req.user.role !== 'admin') {
      const isParticipant = await Project.isParticipant(projectId, req.user.id);
      if (!isParticipant && project.mentor_id !== req.user.id) {
        return forbiddenResponse(res);
      }
    }

    // Get additional project details
    const participants = await Project.getParticipants(projectId);
    const tasks = await Task.findByProject(projectId);
    const taskStatusCount = await Task.countByStatus(projectId);

    successResponse(res, {
      ...project,
      participants,
      tasks,
      taskStatusCount
    });
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.updateProject = async (req, res) => {
  try {
    const projectId = req.params.id;

    // Get project
    const project = await Project.findById(projectId);
    if (!project) {
      return notFoundResponse(res, 'Project not found');
    }

    // Check if user is the mentor or admin
    if (req.user.role !== 'admin' && project.mentor_id !== req.user.id) {
      return forbiddenResponse(res);
    }

    // Update project
    const updatedProject = await Project.update(projectId, req.body);

    successResponse(res, updatedProject);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.deleteProject = async (req, res) => {
  try {
    const projectId = req.params.id;

    // Get project
    const project = await Project.findById(projectId);
    if (!project) {
      return notFoundResponse(res, 'Project not found');
    }

    // Check if user is the mentor or admin
    if (req.user.role !== 'admin' && project.mentor_id !== req.user.id) {
      return forbiddenResponse(res);
    }

    // Delete project
    await Project.delete(projectId);

    successResponse(res, { message: 'Project deleted successfully' });
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.addProjectParticipant = async (req, res) => {
  try {
    const projectId = req.params.id;
    const { user_id, role = 'collaborator' } = req.body;

    // Get project
    const project = await Project.findById(projectId);
    if (!project) {
      return notFoundResponse(res, 'Project not found');
    }

    // Check if user is the mentor or admin
    if (req.user.role !== 'admin' && project.mentor_id !== req.user.id) {
      return forbiddenResponse(res);
    }

    // Add participant
    await Project.addParticipant(projectId, user_id, role);

    // Create notification
    await Notification.create({
      user_id,
      title: 'Added to Project',
      message: `You've been added to project "${project.title}"`,
      link: `/projects/${projectId}`
    });

    successResponse(res, { message: 'Participant added successfully' });
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.removeProjectParticipant = async (req, res) => {
  try {
    const projectId = req.params.id;
    const { user_id } = req.body;

    // Get project
    const project = await Project.findById(projectId);
    if (!project) {
      return notFoundResponse(res, 'Project not found');
    }

    // Check if user is the mentor or admin
    if (req.user.role !== 'admin' && project.mentor_id !== req.user.id) {
      return forbiddenResponse(res);
    }

    // Remove participant
    await Project.removeParticipant(projectId, user_id);

    successResponse(res, { message: 'Participant removed successfully' });
  } catch (err) {
    errorResponse(res, err.message);
  }
};