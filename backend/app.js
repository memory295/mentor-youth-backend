const express = require('express');
const { generalLimiter, authLimiter } = require('./middlewares/rateLimit');
const cors = require('cors');
const securityHeaders = require('./middlewares/security');
const logger = require('./middlewares/logger');
const errorHandler = require('./middlewares/errorHandler');
const auth = require('./middlewares/auth');
const { roleCheck } = require('./middlewares/roleCheck');
const { validate } = require('./middlewares/validate');
const { upload, handleUploadErrors } = require('./middlewares/upload');
const sanitizers = require('./middlewares/sanitize');
const validators = require('./middlewares/validators');
const authController = require('./controllers/authController');
const userController = require('./controllers/userController');
const projectController = require('./controllers/projectController');
const { successResponse } = require('./utils/responses');
const adminRoutes = require('./routes/adminRoutes');
const menteeRoutes = require('./routes/mentees');
// const menteeProfileRouter = require('./routes/mentee-profile'); // Remove if redundant
const eventsRoutes = require('./routes/events');

const app = express();

app.use(cors({
  origin: true, // Allow all origins in development
  credentials: true // Allow cookies/authorization headers
}));

// 1. Security and CORS
app.use(securityHeaders);

// 2. Request parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 3. Logging
app.use(logger);

// 4. Rate limiting
app.use(generalLimiter);
app.use('/api/auth', authLimiter);

// 5. Routes
app.use('/api/mentee', menteeRoutes); // Handles /api/mentee/onboard and other mentee routes
app.use('/api/admin', adminRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/mentors', require('./routes/mentors'));
app.use('/api/mentorships', require('./routes/mentorships'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/sessions', require('./routes/sessions'));
app.use('/api/mentee/projects', require('./routes/mentee-projects')); // Add mentee projects routes
app.use('/api/mentee/projects', require('./routes/mentee-projects'));
app.use('/api/messages', require('./routes/messages'));
app.use('/api/notifications', require('./routes/notifications'));

// 6. Auth Routes with validation
app.post('/api/auth/register',
  validate(validators.validateRegister),
  sanitizers.sanitizeUserInput,
  authController.register
);

app.post('/api/auth/login',
  validate(validators.validateLogin),
  sanitizers.sanitizeUserInput,
  authController.login
);

// New status check route
app.get('/api/auth/status',
  auth, // Use authenticate middleware
  authController.getStatus
);

// 7. Users route
app.get('/api/users',
  auth,
  roleCheck(['admin']),
  validate(validators.validatePagination),
  sanitizers.sanitizePagination,
  userController.getAllUsers
);

// 8. Project creation route
app.post('/api/projects',
  auth,
  roleCheck(['admin', 'mentor']),
  validate(validators.validateProjectCreate),
  sanitizers.sanitizeUserInput,
  projectController.createProject
);

// 9. File upload route
app.post('/api/upload',
  auth,
  upload.single('file'),
  handleUploadErrors,
  (req, res) => {
    successResponse(res, { filePath: req.file.path });
  }
);

// 10. Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// 11. Error handler (must be last)
app.use(errorHandler);

module.exports = app;