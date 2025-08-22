import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/common/ProtectedRoute';
import Login from './components/auth/Login';
import Signup from './components/auth/Signup';
import Layout from './components/layout/Layout';
import Dashboard from './components/dashboard/Dashboard';
import TaskList from './components/tasks/TaskList';
import TaskForm from './components/tasks/TaskForm';
import UserManagement from './components/users/UserManagement';
import CalendarView from './components/calendar/CalendarView';
import './App.css';

function App() {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/unauthorized" element={<h1>Unauthorized</h1>} />

      {/* Protected Routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="tasks" element={<TaskList />} />
        <Route path="calendar" element={<CalendarView />} />
        <Route
          path="tasks/new"
          element={<ProtectedRoute allowedRoles={['Manager', 'Admin']} children={<TaskForm />} />}
        />
        <Route
          path="tasks/edit/:id"
          element={<ProtectedRoute allowedRoles={['Manager', 'Admin']} children={<TaskForm />} />}
        />
        <Route
          path="users"
          element={<ProtectedRoute allowedRoles={['Admin']} children={<UserManagement />} />}
        />
      </Route>

      {/* Not Found */}
      <Route path="*" element={<div>404 Not Found</div>} />
    </Routes>
  );
}

export default App;
