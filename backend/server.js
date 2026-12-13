require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');
const { startCronJobs } = require('./services/cronService');

const PORT = process.env.PORT || 5000;
const HOST = '0.0.0.0';

const startServer = async () => {
  try {
    await connectDB();
    startCronJobs();

    const server = app.listen(PORT, HOST, () => {
      console.log(`NexCart backend server running on http://${HOST}:${PORT}`);
    });

    process.on('SIGTERM', () => {
      console.log('SIGTERM received. Closing server gracefully...');
      server.close(() => process.exit(0));
    });
  } catch (err) {
    console.error('Failed to start NexCart server:', err.message);
    process.exit(1);
  }
};

startServer();
