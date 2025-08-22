import express from 'express';
import * as userController from '../controllers/userController';
import * as authController from '../controllers/authController';

const router = express.Router();

// All routes are protected
router.use(authController.protect);

// Routes for current user
router.get('/me', userController.getMe, userController.getUser);
router.patch('/updateMe', userController.updateMe);
router.delete('/deleteMe', userController.deleteMe);
router.patch('/updateMyPassword', authController.updatePassword);

// Admin only routes
router.get('/', authController.restrictTo('Admin'), userController.getAllUsers);
router.post('/', authController.restrictTo('Admin'), userController.createUser);

router.get('/:id', authController.restrictTo('Admin'), userController.getUser);
router.patch('/:id', authController.restrictTo('Admin'), userController.updateUser);
router.delete('/:id', authController.restrictTo('Admin'), userController.deleteUser);

router.patch('/:id/role', authController.restrictTo('Admin'), userController.updateUserRole);

export default router;
