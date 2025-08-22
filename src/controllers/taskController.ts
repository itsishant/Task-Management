import { Request, Response, NextFunction } from 'express';
import { Task, ITask } from '../models/tasks';
import { User } from '../models/users';
import AppError from '../utils/appError';
import { Types } from 'mongoose';

// Extend Request interface
interface AuthenticatedRequest extends Request {
    user?: any;
}

export const getAllTasks = async (req: Request, res: Response, next: NextFunction) => {
    try {
        // 1) Basic filtering
        const queryObj = { ...req.query };
        const excludedFields = ['page', 'sort', 'limit', 'fields'];
        excludedFields.forEach(el => delete (queryObj as any)[el]);

        // 2) Advanced filtering
        let queryStr = JSON.stringify(queryObj);
        queryStr = queryStr.replace(/\b(gte|gt|lte|lt)\b/g, match => `$${match}`);

        let query = Task.find(JSON.parse(queryStr));

        // 3) Sorting
        if (req.query.sort) {
            const sortBy = (req.query.sort as string).split(',').join(' ');
            query = query.sort(sortBy);
        } else {
            query = query.sort('-createdAt');
        }

        // 4) Field limiting
        if (req.query.fields) {
            const fields = (req.query.fields as string).split(',').join(' ');
            query = query.select(fields);
        } else {
            query = query.select('-__v');
        }

        // 5) Pagination
        const page = parseInt(req.query.page as string, 10) || 1;
        const limit = parseInt(req.query.limit as string, 10) || 100;
        const skip = (page - 1) * limit;

        query = query.skip(skip).limit(limit);

        // 6) Execute query
        const tasks = await query;

        // 7) Send response
        res.status(200).json({
            status: 'success',
            results: tasks.length,
            data: {
                tasks
            }
        });
    } catch (err) {
        next(err);
    }
};

export const getTask = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const task = await Task.findById(req.params.id);
        
        if (!task) {
            return next(new AppError('No task found with that ID', 404));
        }

        // Check if user has permission to view this task
        if (
            (req.user as any).role !== 'Admin' && 
            task.assignedTo.toString() !== (req.user as any)._id.toString() &&
            task.createdBy.toString() !== (req.user as any)._id.toString()
        ) {
            return next(new AppError('You do not have permission to view this task', 403));
        }

        res.status(200).json({
            status: 'success',
            data: {
                task
            }
        });
    } catch (err) {
        next(err);
    }
};

export const createTask = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        // Only allow managers and admins to create tasks
        if ((req.user as any).role === 'User') {
            return next(new AppError('You do not have permission to create tasks', 403));
        }

        // Check if assigned user exists
        const assignedUser = await User.findById(req.body.assignedTo);
        if (!assignedUser) {
            return next(new AppError('No user found with that ID', 404));
        }

        const newTask = await Task.create({
            ...req.body,
            createdBy: (req.user as any)._id,
            createdByEmail: (req.user as any).email,
            assignedToEmail: assignedUser.email
        });

        res.status(201).json({
            status: 'success',
            data: {
                task: newTask
            }
        });
    } catch (err) {
        next(err);
    }
};

export const updateTask = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const task = await Task.findById(req.params.id);
        
        if (!task) {
            return next(new AppError('No task found with that ID', 404));
        }

        // Check permissions
        const isAdmin = (req.user as any).role === 'Admin';
        const isCreator = task.createdBy.toString() === (req.user as any)._id.toString();
        const isAssigned = task.assignedTo.toString() === (req.user as any)._id.toString();

        // Only admin or creator can update task details
        // Assigned user can only update status and add comments
        if (!isAdmin && !isCreator) {
            if (isAssigned && Object.keys(req.body).length === 1 && req.body.status) {
                // Allow assigned user to update status only
                task.status = req.body.status;
                await task.save();
                
                return res.status(200).json({
                    status: 'success',
                    data: {
                        task
                    }
                });
            }
            
            return next(new AppError('You do not have permission to update this task', 403));
        }

        // For admin/creator, update all fields
        const updatedTask = await Task.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        });

        res.status(200).json({
            status: 'success',
            data: {
                task: updatedTask
            }
        });
    } catch (err) {
        next(err);
    }
};

export const deleteTask = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const task = await Task.findById(req.params.id);
        
        if (!task) {
            return next(new AppError('No task found with that ID', 404));
        }

        // Only admin or creator can delete task
        const isAdmin = (req.user as any).role === 'Admin';
        const isCreator = task.createdBy.toString() === (req.user as any)._id.toString();

        if (!isAdmin && !isCreator) {
            return next(new AppError('You do not have permission to delete this task', 403));
        }

        await Task.findByIdAndDelete(req.params.id);

        res.status(204).json({
            status: 'success',
            data: null
        });
    } catch (err) {
        next(err);
    }
};

export const getMyTasks = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const tasks = await Task.find({ 
            $or: [
                { assignedTo: (req.user as any)._id },
                { createdBy: (req.user as any)._id }
            ]
        }).sort('-createdAt');

        res.status(200).json({
            status: 'success',
            results: tasks.length,
            data: {
                tasks
            }
        });
    } catch (err) {
        next(err);
    }
};

export const getTasksByUser = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        // Only admin can view all tasks
        if ((req.user as any).role !== 'Admin') {
            return next(new AppError('You do not have permission to view these tasks', 403));
        }

        const userId = req.params.userId;
        const tasks = await Task.find({
            $or: [
                { assignedTo: userId },
                { createdBy: userId }
            ]
        }).sort('-createdAt');

        res.status(200).json({
            status: 'success',
            results: tasks.length,
            data: {
                tasks
            }
        });
    } catch (err) {
        next(err);
    }
};

export const getTasksByStatus = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const { status } = req.params;
        const query: any = { status };

        // Non-admin users can only see their own tasks
        if ((req.user as any).role !== 'Admin') {
            query.$or = [
                { assignedTo: (req.user as any)._id },
                { createdBy: (req.user as any)._id }
            ];
        }

        const tasks = await Task.find(query).sort('-createdAt');

        res.status(200).json({
            status: 'success',
            results: tasks.length,
            data: {
                tasks
            }
        });
    } catch (err) {
        next(err);
    }
};

export const getTasksByDateRange = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const { startDate, endDate } = req.query;
        
        if (!startDate || !endDate) {
            return next(new AppError('Please provide both start and end dates', 400));
        }

        const query: any = {
            dueDate: {
                $gte: new Date(startDate as string),
                $lte: new Date(endDate as string)
            }
        };

        // Non-admin users can only see their own tasks
        if ((req.user as any).role !== 'Admin') {
            query.$or = [
                { assignedTo: (req.user as any)._id },
                { createdBy: (req.user as any)._id }
            ];
        }

        const tasks = await Task.find(query).sort('dueDate');

        res.status(200).json({
            status: 'success',
            results: tasks.length,
            data: {
                tasks
            }
        });
    } catch (err) {
        next(err);
    }
};
