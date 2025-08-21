import { Request, Response } from "express";
import { Task } from "../models/tasks.js";
import { User } from "../models/users.js";
import { AppError } from "../middleware/errorHandler.js";

interface AuthRequest extends Request {
  user?: any;
}

export class TaskController {
  // Get all tasks (with optional filters)
  static async getAllTasks(req: AuthRequest, res: Response) {
    try {
      const userId = req.user.userId;
      const { status, assignedTo } = req.query;
      const filter: any = { createdBy: userId };
      
      // Get current user
      const user = await User.findById(userId);
      if (!user) {
        throw new AppError('User not found', 404);
      }

      // Admins can see all tasks
      if (user.role === 'Admin') {
        delete filter.createdBy;
      }
      
      // Managers can see their tasks and their team's tasks
      if (user.role === 'Manager') {
        const teamUsers = await User.find({ manager: user._id }).select('_id');
        const teamUserIds = teamUsers.map(u => u._id);
        filter.$or = [
          { createdBy: userId },
          { assignedTo: { $in: teamUserIds } }
        ];
      }

      // Regular users can only see their assigned tasks
      if (user.role === 'User') {
        filter.assignedTo = userId;
      }

      // Apply filters
      if (status) filter.status = status;
      if (assignedTo) filter.assignedTo = assignedTo;

      const tasks = await Task.find(filter)
        .populate('assignedTo', 'name email')
        .populate('createdBy', 'name email')
        .sort({ createdAt: -1 });

      res.status(200).json({
        success: true,
        count: tasks.length,
        data: tasks,
      });
    } catch (error) {
      throw new AppError('Error fetching tasks', 500);
    }
  }

  // Get single task by ID
  static async getTask(req: AuthRequest, res: Response) {
    try {
      const taskId = req.params.id;
      const userId = req.user.userId;

      const task = await Task.findById(taskId)
        .populate('assignedTo', 'name email')
        .populate('createdBy', 'name email');

      if (!task) {
        throw new AppError('Task not found', 404);
      }

      // Get current user
      const user = await User.findById(userId);
      if (!user) {
        throw new AppError('User not found', 404);
      }

      // Check permissions
      if (
        user.role !== 'Admin' && 
        task.createdBy.toString() !== userId && 
        (task.assignedTo && task.assignedTo.toString() !== userId)
      ) {
        throw new AppError('Not authorized to view this task', 403);
      }

      res.status(200).json({
        success: true,
        data: task,
      });
    } catch (error) {
      throw new AppError('Error fetching task', 500);
    }
  }

  // Create a new task
  static async createTask(req: AuthRequest, res: Response) {
    try {
      const { title, description, status, assignedTo, dueDate } = req.body;
      const createdBy = req.user.userId;

      // Validate required fields
      if (!title || !status) {
        throw new AppError('Title and status are required', 400);
      }

      // Check if assigned user exists
      if (assignedTo) {
        const userExists = await User.findById(assignedTo);
        if (!userExists) {
          throw new AppError('Assigned user not found', 404);
        }
      }

      const task = await Task.create({
        title,
        description,
        status,
        assignedTo: assignedTo || null,
        createdBy,
        dueDate: dueDate || null,
      });

      const populatedTask = await Task.findById(task._id)
        .populate('assignedTo', 'name email')
        .populate('createdBy', 'name email');

      res.status(201).json({
        success: true,
        message: 'Task created successfully',
        data: populatedTask,
      });
    } catch (error) {
      throw new AppError('Error creating task', 500);
    }
  }

  // Update a task
  static async updateTask(req: AuthRequest, res: Response) {
    try {
      const { title, description, status, assignedTo, dueDate } = req.body;
      const taskId = req.params.id;
      const userId = req.user.userId;

      // Check if task exists
      const task = await Task.findById(taskId);
      if (!task) {
        throw new AppError('Task not found', 404);
      }

      // Check if user is the creator or has admin/manager role
      const user = await User.findById(userId);
      if (!user) {
        throw new AppError('User not found', 404);
      }

      if (task.createdBy.toString() !== userId && !['Admin', 'Manager'].includes(user.role)) {
        throw new AppError('Not authorized to update this task', 403);
      }

      // Check if assigned user exists
      if (assignedTo) {
        const userExists = await User.findById(assignedTo);
        if (!userExists) {
          throw new AppError('Assigned user not found', 404);
        }
      }

      // Update task fields
      const updateData: any = {};
      if (title) updateData.title = title;
      if (description) updateData.description = description;
      if (status) updateData.status = status;
      if (assignedTo) updateData.assignedTo = assignedTo;
      if (dueDate) updateData.dueDate = dueDate;

      const updatedTask = await Task.findByIdAndUpdate(
        taskId,
        { $set: updateData },
        { new: true, runValidators: true }
      )
      .populate('assignedTo', 'name email')
      .populate('createdBy', 'name email');

      res.status(200).json({
        success: true,
        message: 'Task updated successfully',
        data: updatedTask,
      });
    } catch (error) {
      throw new AppError('Error updating task', 500);
    }
  }

  // Delete a task
  static async deleteTask(req: AuthRequest, res: Response) {
    try {
      const taskId = req.params.id;
      const userId = req.user.userId;

      // Check if task exists
      const task = await Task.findById(taskId);
      if (!task) {
        throw new AppError('Task not found', 404);
      }

      // Check if user is the creator or has admin role
      const user = await User.findById(userId);
      if (!user) {
        throw new AppError('User not found', 404);
      }

      if (task.createdBy.toString() !== userId && user.role !== 'Admin') {
        throw new AppError('Not authorized to delete this task', 403);
      }

      await Task.findByIdAndDelete(taskId);

      res.status(200).json({
        success: true,
        message: 'Task deleted successfully',
        data: {},
      });
    } catch (error) {
      throw new AppError('Error deleting task', 500);
    }
  }

  // Update task status
  static async updateTaskStatus(req: AuthRequest, res: Response) {
    try {
      const { status } = req.body;
      const taskId = req.params.id;
      const userId = req.user.userId;

      // Check if task exists
      const task = await Task.findById(taskId);
      if (!task) {
        throw new AppError('Task not found', 404);
      }

      // Check if user is assigned to the task or is the creator
      if (
        (task.assignedTo && task.assignedTo.toString() !== userId) && 
        task.createdBy.toString() !== userId &&
        !['Admin', 'Manager'].includes(req.user.role)
      ) {
        throw new AppError('Not authorized to update this task status', 403);
      }

      // Update status
      task.status = status;
      await task.save();

      const populatedTask = await Task.findById(task._id)
        .populate('assignedTo', 'name email')
        .populate('createdBy', 'name email');

      res.status(200).json({
        success: true,
        message: 'Task status updated successfully',
        data: populatedTask,
      });
    } catch (error) {
      throw new AppError('Error updating task status', 500);
    }
  }
}
