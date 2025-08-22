import { Request, Response, NextFunction } from 'express';
import { User, IUser } from '../models/users';
import AppError from '../utils/appError';

// Extend Request interface
interface AuthenticatedRequest extends Request {
    user?: any;
}

export const getAllUsers = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const users = await User.find().select('-__v -password -passwordChangedAt');
        
        res.status(200).json({
            status: 'success',
            results: users.length,
            data: {
                users
            }
        });
    } catch (err) {
        next(err);
    }
};

export const getUser = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const user = await User.findById(req.params.id).select('-__v -password -passwordChangedAt');
        
        if (!user) {
            return next(new AppError('No user found with that ID', 404));
        }

        // Only admin can view other users' details
        if ((req.user as any).role !== 'Admin' && (req.user as any)._id.toString() !== req.params.id) {
            return next(new AppError('You do not have permission to view this user', 403));
        }

        res.status(200).json({
            status: 'success',
            data: {
                user
            }
        });
    } catch (err) {
        next(err);
    }
};

export const updateMe = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        // 1) Create error if user POSTs password data
        if (req.body.password || req.body.passwordConfirm) {
            return next(
                new AppError(
                    'This route is not for password updates. Please use /updateMyPassword.',
                    400
                )
            );
        }

        // 2) Filtered out unwanted fields names that are not allowed to be updated
        const filteredBody: any = {};
        const allowedFields = ['name', 'email', 'department', 'position', 'phone', 'avatar'];
        
        Object.keys(req.body).forEach(el => {
            if (allowedFields.includes(el)) {
                filteredBody[el] = req.body[el];
            }
        });

        // 3) Update user document
        const updatedUser = await User.findByIdAndUpdate(
            (req.user as any)._id,
            filteredBody,
            {
                new: true,
                runValidators: true
            }
        ).select('-__v -password -passwordChangedAt');

        res.status(200).json({
            status: 'success',
            data: {
                user: updatedUser
            }
        });
    } catch (err) {
        next(err);
    }
};

export const deleteMe = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        await User.findByIdAndUpdate((req.user as any)._id, { isActive: false });

        res.status(204).json({
            status: 'success',
            data: null
        });
    } catch (err) {
        next(err);
    }
};

export const createUser = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        // Only admin can create new users
        if ((req.user as any).role !== 'Admin') {
            return next(new AppError('You do not have permission to create users', 403));
        }

        const newUser = await User.create({
            name: req.body.name,
            email: req.body.email,
            password: req.body.password,
            role: req.body.role || 'User',
            department: req.body.department,
            position: req.body.position,
            phone: req.body.phone
        });

        // Remove password from output
        (newUser as any).password = undefined;

        res.status(201).json({
            status: 'success',
            data: {
                user: newUser
            }
        });
    } catch (err) {
        next(err);
    }
};

export const updateUser = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        // Only admin can update users
        if ((req.user as any).role !== 'Admin') {
            return next(new AppError('You do not have permission to update users', 403));
        }

        // Filter out unwanted fields that are not allowed to be updated
        const filteredBody: any = { ...req.body };
        const restrictedFields = ['password', 'passwordConfirm', 'passwordChangedAt', 'passwordResetToken', 'passwordResetExpires'];
        
        restrictedFields.forEach(field => delete filteredBody[field]);

        const updatedUser = await User.findByIdAndUpdate(
            req.params.id,
            filteredBody,
            {
                new: true,
                runValidators: true
            }
        ).select('-__v -password -passwordChangedAt');

        if (!updatedUser) {
            return next(new AppError('No user found with that ID', 404));
        }

        res.status(200).json({
            status: 'success',
            data: {
                user: updatedUser
            }
        });
    } catch (err) {
        next(err);
    }
};

export const deleteUser = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        // Only admin can delete users
        if ((req.user as any).role !== 'Admin') {
            return next(new AppError('You do not have permission to delete users', 403));
        }

        const user = await User.findByIdAndDelete(req.params.id);

        if (!user) {
            return next(new AppError('No user found with that ID', 404));
        }

        res.status(204).json({
            status: 'success',
            data: null
        });
    } catch (err) {
        next(err);
    }
};

export const getMe = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    req.params.id = (req.user as any)._id;
    next();
};

export const updateUserRole = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        // Only admin can update roles
        if ((req.user as any).role !== 'Admin') {
            return next(new AppError('You do not have permission to update user roles', 403));
        }

        const { role } = req.body;
        
        if (!['Admin', 'Manager', 'User'].includes(role)) {
            return next(new AppError('Invalid role. Must be Admin, Manager, or User', 400));
        }

        const user = await User.findByIdAndUpdate(
            req.params.id,
            { role },
            {
                new: true,
                runValidators: true
            }
        ).select('-__v -password -passwordChangedAt');

        if (!user) {
            return next(new AppError('No user found with that ID', 404));
        }

        res.status(200).json({
            status: 'success',
            data: {
                user
            }
        });
    } catch (err) {
        next(err);
    }
};
