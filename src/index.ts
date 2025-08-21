import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import hpp from 'hpp';
import { SignUpController } from './routes/signup.js';
import { connection } from './models/connection.js';
import { LoginController } from './routes/login.js';
import { authMiddleware } from './authentication/auth.js';
import { authRole } from './authentication/authRole.js';
import { TaskController } from './routes/task.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { Request, Response, NextFunction } from 'express';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env' });

const app = express();

// 1) GLOBAL MIDDLEWARES
// Set security HTTP headers
app.use(helmet());

// Development logging
if (process.env.NODE_ENV === 'development') {
  const morgan = await import('morgan');
  app.use(morgan.default('dev'));
}

// Limit requests from same API
const limiter = rateLimit({
  max: 100,
  windowMs: 60 * 60 * 1000,
  message: 'Too many requests from this IP, please try again in an hour!'
});
app.use('/api', limiter);

// Body parser, reading data from body into req.body
app.use(express.json({ limit: '10kb' }));

// Data sanitization against NoSQL query injection
app.use(mongoSanitize());

// Prevent parameter pollution
app.use(hpp({
  whitelist: [
    'status',
    'assignedTo',
    'priority',
    'dueDate'
  ]
}));

// Enable CORS
app.use(cors());
app.options('*', cors());

// Test middleware
app.use((req: Request, res: Response, next: NextFunction) => {
  req.requestTime = new Date().toISOString();
  next();
});

// 2) ROUTES
// Health check route
app.get('/api/v1/health', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'success',
    message: 'Server is healthy',
    timestamp: new Date().toISOString()
  });
});

// Auth Routes
app.post('/api/v1/signup', SignUpController.Signup);
app.post('/api/v1/login', LoginController.Login);

// Task Routes
app.use(authMiddleware); // Protect all routes after this middleware

app.get('/api/v1/tasks', TaskController.getAllTasks);
app.get('/api/v1/tasks/:id', TaskController.getTask);
app.post('/api/v1/tasks', authRole('Admin', 'Manager'), TaskController.createTask);
app.put('/api/v1/tasks/:id', authRole('Admin', 'Manager'), TaskController.updateTask);
app.delete('/api/v1/tasks/:id', authRole('Admin', 'Manager'), TaskController.deleteTask);
app.patch('/api/v1/tasks/:id/status', TaskController.updateTaskStatus);

// 3) ERROR HANDLING
app.use(notFound);
app.use(errorHandler);

// 4) START SERVER
const PORT = process.env.PORT || 3000;

// Connect to database before starting the server
connection().then(() => {
  const server = app.listen(PORT, () => {
    console.log(`Server is running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });

  // Handle unhandled promise rejections
  process.on('unhandledRejection', (err: Error) => {
    console.error('UNHANDLED REJECTION! 💥 Shutting down...');
    console.error(err);
    server.close(() => {
      process.exit(1);
    });
  });

  // Handle uncaught exceptions
  process.on('uncaughtException', (err: Error) => {
    console.error('UNCAUGHT EXCEPTION! 💥 Shutting down...');
    console.error(err);
    server.close(() => {
      process.exit(1);
    });
  });

  // Handle SIGTERM for graceful shutdown
  process.on('SIGTERM', () => {
    console.log('👋 SIGTERM RECEIVED. Shutting down gracefully');
    server.close(() => {
      console.log('💥 Process terminated!');
    });
  });
}).catch((err: Error) => {
  console.error('Failed to connect to database:', err);
  process.exit(1);
});
