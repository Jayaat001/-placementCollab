import { Link } from "react-router-dom";
import { Compass } from "lucide-react";
import { dashboardPathFor, useAuth } from "../../context/AuthContext";

export default function NotFound({ inApp = false }) {
  const { isAuthenticated, user } = useAuth();
  return (
    <div className={`flex flex-col items-center justify-center px-4 text-center ${inApp ? "py-16" : "min-h-[60vh] py-20"}`}>
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-lavender text-lavender-700">
        <Compass aria-hidden="true" size={26} />
      </span>
      <p className="text-sm font-semibold text-primary">404</p>
      <h1 className="mt-1 text-3xl font-bold tracking-tight text-ink">Page not found</h1>
      <p className="mt-2 max-w-md text-ink-subtle">The page you are looking for doesn't exist or may have moved.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {isAuthenticated ? (
          <Link to={dashboardPathFor(user?.role)} className="btn-primary">
            Back to dashboard
          </Link>
        ) : (
          <Link to="/" className="btn-primary">
            Go to home
          </Link>
        )}
        {!inApp && (
          <Link to="/about" className="btn-secondary">
            About the portal
          </Link>
        )}
      </div>
    </div>
  );
}
