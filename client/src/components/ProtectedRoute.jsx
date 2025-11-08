import { Navigate } from 'react-router-dom';

export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');
  
  if (!token) {
    return <Navigate to="/login" replace />;
  }

  // Decode token to get user role
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    const userRole = payload.role;

    // If no roles specified, allow all authenticated users
    if (allowedRoles.length === 0) {
      return children;
    }

    // Check if user's role is in the allowed roles
    if (allowedRoles.includes(userRole)) {
      return children;
    }

    // User doesn't have permission, redirect to their appropriate dashboard
    switch (userRole) {
      case 'admin':
        return <Navigate to="/admin/dashboard" replace />;
      case 'event_office':
        return <Navigate to="/events-office/dashboard" replace />;
      case 'vendor':
        return <Navigate to="/vendor/dashboard" replace />;
      default:
        return <Navigate to="/dashboard" replace />;
    }
  } catch (error) {
    console.error('Token decode error:', error);
    return <Navigate to="/login" replace />;
  }
}
