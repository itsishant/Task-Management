import api from './api';
import type { User, UserFormData, UserRole } from '../types/index';

export const fetchUsers = async () => {
  const response = await api.get<{ users: User[] }>('/users');
  return response.data.users;
};

export const getAllUsers = fetchUsers;

export const fetchUserById = async (id: string) => {
  const response = await api.get<{ user: User }>(`/users/${id}`);
  return response.data.user;
};

export const createUser = async (userData: UserFormData) => {
  const response = await api.post<{ user: User }>('/users', userData);
  return response.data.user;
};

export const updateUser = async (id: string, userData: Partial<UserFormData>) => {
  const response = await api.patch<{ user: User }>(`/users/${id}`, userData);
  return response.data.user;
};

export const deleteUser = async (id: string) => {
  await api.delete(`/users/${id}`);
};

export const updateUserRole = async (id: string, role: UserRole) => {
  const response = await api.patch<{ user: User }>(`/users/${id}/role`, { role });
  return response.data.user;
};
