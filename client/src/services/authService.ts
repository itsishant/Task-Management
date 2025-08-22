import api from './api';
import type { LoginCredentials, SignupData, AuthResponse, User } from '../types/index';

export const login = async (credentials: LoginCredentials): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>('/auth/login', credentials);
  return response.data;
};

export const signup = async (userData: SignupData): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>('/auth/signup', userData);
  return response.data;
};

export const getCurrentUser = async (): Promise<User> => {
  const response = await api.get<{ user: User }>('/auth/me');
  return response.data.user;
};

export const logout = (): void => {
  localStorage.removeItem('token');
  window.location.href = '/login';
};

export const isAuthenticated = (): boolean => {
  return !!localStorage.getItem('token');
};
