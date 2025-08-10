const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const projectController = require('../controllers/projectController');

// Create project
router.post('/', auth, projectController.createProject);

// Get all projects (filtered by user role)
router.get('/', auth, projectController.getProjects);

// Get project details
router.get('/:id', auth, projectController.getProjectDetails);

// Update project
router.put('/:id', auth, projectController.updateProject);

// Delete project
router.delete('/:id', auth, projectController.deleteProject);

// Add participant to project
router.post('/:id/participants', auth, projectController.addParticipant);

// Remove participant from project
router.delete('/:id/participants/:userId', auth, projectController.removeParticipant);

module.exports = router;