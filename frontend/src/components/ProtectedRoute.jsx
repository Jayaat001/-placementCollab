import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { dashboardPathFor, resolveRedirect } from "../utils/routes";

/**
 * Route guard.
 * - Not logged in → /login (the intended path is kept in `state.from`).
 * - Logged in with a role not in `allowedRoles` → that user's own dashboard.
 * Client-side only: the API enforces the real authorisation.
 */
export default function ProtectedRoute({ allowedRoles, children }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }
  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to={dashboardPathFor(user?.role)} replace />;
  }
  return children ?? <Outlet />;
}

/** For /login and /register: a logged-in visitor goes straight to their dashboard. */
export function GuestOnly({ children }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  if (isAuthenticated) return <Navigate to={resolveRedirect(location.state?.from, user?.role)} replace />;
  return children ?? <Outlet />;
}
