// Simple test to check if we can start the server
process.env.NODE_ENV = 'development';
process.env.PORT = '3000';
process.env.MONGO_URL = 'mongodb://localhost:27017/task_management';
process.env.JWT_SECRET = 'your-super-secret-jwt-key-here-make-it-long-and-secure';
process.env.JWT_EXPIRES_IN = '7d';
process.env.JWT_COOKIE_EXPIRES = '7';

console.log('Environment variables set for testing');
