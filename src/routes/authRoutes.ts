import express from 'express';
import authController from '../controllers/authController';

const router = express.Router();

// Public routes
router.post('/signup', authController.signup);
router.post('/login', authController.login);
router.post('/forgotPassword', authController.forgotPassword);
router.patch('/resetPassword/:token', authController.resetPassword);

// Protected routes (require authentication)
router.use(authController.protect);

router.patch('/updateMyPassword', authController.updatePassword);

// Only admin can access these routes
router.use(authController.restrictTo('Admin'));

// Admin routes for user management
export default router;
