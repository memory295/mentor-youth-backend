const Task = require('../models/Task');
const Project = require('../models/Project');
const Notification = require('../models/Notification');
const { successResponse, errorResponse, notFoundResponse, forbiddenResponse } = require('../utils/responses');

exports.createTask = async (req, res) => {
  try {
    const projectId = req.params.projectId;
    const { title, description, assigned_to, due_date } = req.body;

    // Get project
    const project = await Project.findById(projectId);
    if (!project) {
      return notFoundResponse(res, 'Project not found');
    }

    // Check if user has permission (mentor or admin)
    if (req.user.role !== 'admin' && project.mentor_id !== req.user.id) {
      return forbiddenResponse(res);
    }

    // Create task
    const task = await Task.create({
      project_id: projectId,
      title,
      description,
      assigned_to,
      due_date
    });

    // Notify assigned user if different from creator
    if (assigned_to && assigned_to !== req.user.id) {
      await Notification.create({
        user_id: assigned_to,
        title: 'New Task Assigned',
        message: `You've been assigned a new task: "${title}"`,
        link: `/projects/${projectId}/tasks/${task.id}`
      });
    }

    successResponse(res, task, 201);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.getProjectTasks = async (req, res) => {
  try {
    const projectId = req.params.projectId;

    // Get project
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

    // Get tasks
    const tasks = await Task.findByProject(projectId);

    successResponse(res, tasks);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.updateTask = async (req, res) => {
  try {
    const taskId = req.params.id;
    const updates = req.body;

    // Get task
    const task = await Task.findById(taskId);
    if (!task) {
      return notFoundResponse(res, 'Task not found');
    }

    // Get project
    const project = await Project.findById(task.project_id);
    if (!project) {
      return notFoundResponse(res, 'Project not found');
    }

    // Check if user has permission
    // Mentor/admin can update any task, assigned user can update their own tasks
    if (
      req.user.role !== 'admin' && 
      project.mentor_id !== req.user.id && 
      task.assigned_to !== req.user.id
    ) {
      return forbiddenResponse(res);
    }

    // Update task
    const updatedTask = await Task.update(taskId, updates);

    // Notify relevant users if status changed
    if (updates.status) {
      const notificationMessage = `Task "${task.title}" status changed to ${updates.status}`;

      // Notify mentor if updated by mentee
      if (req.user.id !== project.mentor_id) {
        await Notification.create({
          user_id: project.mentor_id,
          title: 'Task Status Updated',
          message: notificationMessage,
          link: `/projects/${task.project_id}/tasks/${taskId}`
        });
      }

      // Notify assigned user if different from updater
      if (updatedTask.assigned_to && updatedTask.assigned_to !== req.user.id) {
        await Notification.create({
          user_id: updatedTask.assigned_to,
          title: 'Task Status Updated',
          message: notificationMessage,
          link: `/projects/${task.project_id}/tasks/${taskId}`
        });
      }
    }

    successResponse(res, updatedTask);
  } catch (err) {
    errorResponse(res, err.message);
  }
};

exports.deleteTask = async (req, res) => {
  try {
    const taskId = req.params.id;

    // Get task
    const task = await Task.findById(taskId);
    if (!task) {
      return notFoundResponse(res, 'Task not found');
    }

    // Get project
    const project = await Project.findById(task.project_id);
    if (!project) {
      return notFoundResponse(res, 'Project not found');
    }

    // Check if user has permission (mentor or admin only)
    if (req.user.role !== 'admin' && project.mentor_id !== req.user.id) {
      return forbiddenResponse(res);
    }

    // Delete task
    await Task.delete(taskId);

    successResponse(res, { message: 'Task deleted successfully' });
  } catch (err) {
    errorResponse(res, err.message);
  }
};