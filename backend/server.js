require('dotenv').config();
const db = require('./config/database');
const app = require('./app');

const PORT = process.env.PORT || 5000;

// Test database connection
db.getConnection()
  .then((connection) => {
    console.log('Connected to database');
    connection.release();
    
    // Start the server after successful DB connection
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Database connection failed:', err.stack);
    process.exit(1);
  });