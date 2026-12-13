import { Link, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export function AdminRoute() {
  const { isAuthenticated, isAdmin } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto mt-12 p-6 bg-white border border-red-200 rounded-lg text-center">
        <h2 className="text-xl font-semibold text-red-700 mb-2">
          Access Denied
        </h2>
        <p className="text-sm text-gray-600 mb-4">
          Administrator privileges are required to view this page.
        </p>
        <Link
          to="/events"
          className="inline-block px-4 py-2 text-sm font-medium bg-gray-900 text-white rounded hover:bg-gray-800"
        >
          Back to Events
        </Link>
      </div>
    );
  }

  return <Outlet />;
}
