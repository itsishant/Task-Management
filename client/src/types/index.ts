// User roles
export type UserRole = 'Admin' | 'Manager' | 'User';

// User interface
export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt?: string;
  updatedAt?: string;
}

// Task status type
export type TaskStatus = 'Pending' | 'In Progress' | 'In Review' | 'Completed';

// Task priority type
export type TaskPriority = 'Low' | 'Medium' | 'High';

// Task interface
export interface Task {
  _id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignedTo: string | User;
  createdBy: string | User;
  dueDate: string;
  createdAt?: string;
  updatedAt?: string;
}

// Auth response interface
export interface AuthResponse {
  token: string;
  user: User;
}

// Login credentials interface
export interface LoginCredentials {
  email: string;
  password: string;
}

// Signup data interface
export interface SignupData extends LoginCredentials {
  name: string;
  role?: UserRole;
}

// API response interface
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

// Task filter options
export interface TaskFilterOptions {
  status?: TaskStatus;
  assignedTo?: string;
  createdBy?: string;
  dueDateFrom?: string;
  dueDateTo?: string;
}

// Task form data
export interface TaskFormData {
  title: string;
  description: string;
  status: TaskStatus;
  assignedTo: string;
  dueDate?: string;
}

// User form data
export interface UserFormData {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}
