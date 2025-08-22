import express from 'express';
import * as taskController from '../controllers/taskController';
import * as authController from '../controllers/authController';

const router = express.Router();

// All routes are protected
router.use(authController.protect);

// Routes accessible to all authenticated users
router.get('/my-tasks', taskController.getMyTasks);
router.get('/by-date-range', taskController.getTasksByDateRange);
router.get('/by-status/:status', taskController.getTasksByStatus);

// Routes with role-based access
router
  .route('/')
  .get(taskController.getAllTasks)
  .post(authController.restrictTo('Admin', 'Manager'), taskController.createTask);

router
  .route('/:id')
  .get(taskController.getTask)
  .patch(taskController.updateTask)
  .delete(authController.restrictTo('Admin', 'Manager'), taskController.deleteTask);

// Admin only routes
router.get('/user/:userId', authController.restrictTo('Admin'), taskController.getTasksByUser);

export default router;
