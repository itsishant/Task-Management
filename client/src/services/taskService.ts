import api from './api';
import type { Task, TaskFormData, TaskStatus } from '../types';

export const fetchTasks = async (filters: { status?: TaskStatus; assignedTo?: string } = {}) => {
  const response = await api.get<{ tasks: Task[] }>('/tasks', { params: filters });
  return response.data.tasks;
};

export const fetchTaskById = async (id: string) => {
  const response = await api.get<{ task: Task }>(`/tasks/${id}`);
  return response.data.task;
};

export const getTask = fetchTaskById;

export const createTask = async (taskData: TaskFormData) => {
  const response = await api.post<{ task: Task }>('/tasks', taskData);
  return response.data.task;
};

export const updateTask = async (id: string, taskData: Partial<TaskFormData>) => {
  const response = await api.patch<{ task: Task }>(`/tasks/${id}`, taskData);
  return response.data.task;
};

export const deleteTask = async (id: string) => {
  await api.delete(`/tasks/${id}`);
};

export const updateTaskStatus = async (id: string, status: TaskStatus) => {
  const response = await api.patch<{ task: Task }>(`/tasks/${id}/status`, { status });
  return response.data.task;
};
