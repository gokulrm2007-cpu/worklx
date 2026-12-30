import { Navigate, useLocation } from 'react-router-dom';
import { useAuth, getRoleDashboardPath } from '../context/AuthContext';
import LoadingSpinner from './LoadingSpinner';

export default function ProtectedRoute({ allowedRoles = [], children }) {
  const { user, loading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (loading) {
    return <LoadingSpinner fullScreen text="Verifying your session..." />;
  }

  if (!isAuthenticated || !user) {
    const loginPath =
      allowedRoles.length === 1
        ? `/login/${allowedRoles[0]}`
        : '/login';
    return <Navigate to={loginPath} state={{ from: location.pathname }} replace />;
  }

  // Strictly block users from accessing another role's dashboard
  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleDashboardPath(user.role)} replace />;
  }

  return children;
}
