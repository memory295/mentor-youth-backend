require('dotenv').config();

const PORT = process.env.PORT || 5000;

console.log('🔄 Starting server...');

// Start without database connection first to test basic functionality
const app = require('./app');

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 API available at http://localhost:${PORT}/api`);
  console.log('✅ Server started successfully (database connection will be tested on first request)');
});