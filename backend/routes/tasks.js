const express = require('express');
const router = express.Router();
const auth = require('../middlewares/auth');
const taskController = require('../controllers/taskController');

// Create task
router.post('/', auth, taskController.createTask);

// Get tasks for a project
router.get('/project/:projectId', auth, taskController.getProjectTasks);

// Update task
router.put('/:id', auth, taskController.updateTask);

// Delete task
router.delete('/:id', auth, taskController.deleteTask);

module.exports = router;