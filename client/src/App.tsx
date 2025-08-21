import { BrowserRouter as Router, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import Login from './components/auth/Login';
import Signup from './components/auth/Signup';
import Layout from './components/layout/Layout';
import type { UserRole } from './types';
import './App.css';

// Import page components
import Dashboard from './components/dashboard/Dashboard';
import TaskList from './components/tasks/TaskList';
// import TaskForm from './components/tasks/TaskForm';
import UserManagement from './components/users/UserManagement';
import CalendarView from './components/calendar/CalendarView';

// AppRoutes component to handle all routes
const AppRoutes = () => {
  const { user } = useAuth();

  return (
    <Routes>
      {/* Public routes */}
      <Route 
        path="/login" 
        element={user ? <Navigate to="/dashboard" replace /> : <Login />} 
      />
      <Route 
        path="/signup" 
        element={user ? <Navigate to="/dashboard" replace /> : <Signup />} 
      />
      
      {/* Protected routes */}
      <Route element={
        <ProtectedRoute>
          <Layout />
        </ProtectedRoute>
      }>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="tasks" element={<TaskList />} />
        <Route path="tasks/new" element={<TaskForm />} />
        <Route path="tasks/:id" element={<TaskForm />} />
        <Route path="calendar" element={<CalendarView />} />
        
        {/* Admin only routes */}
        <Route element={
          <ProtectedRoute allowedRoles={['Admin' as UserRole]}>
            <Outlet />
          </ProtectedRoute>
        }>
          <Route path="users" element={<UserManagement />} />
        </Route>
      </Route>
      
      {/* 404 route */}
      <Route path="*" element={<div>404 - Not Found</div>} />
    </Routes>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </Router>
  );
}

export default App;
