import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { BrandIcon } from "../config/navConfig";
import { dashboardPathFor, useAuth } from "../context/AuthContext";

const YEAR = new Date().getFullYear();

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/about", label: "About" },
];

function BrandLink() {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white">
        <BrandIcon aria-hidden="true" size={19} />
      </span>
      <span className="text-[17px] font-bold text-ink">CareerPath</span>
    </Link>
  );
}

export default function PublicLayout() {
  const { isAuthenticated, user } = useAuth();
  const [open, setOpen] = useState(false);
  const linkCls = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
      isActive ? "text-primary" : "text-ink-muted hover:text-ink"
    }`;

  const authLinks = isAuthenticated ? (
    <Link to={dashboardPathFor(user?.role)} className="btn-primary">
      Go to dashboard
    </Link>
  ) : (
    <>
      <NavLink to="/login" className={linkCls}>
        Login
      </NavLink>
      <Link to="/register" className="btn-primary">
        Register
      </Link>
    </>
  );

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <BrandLink />
          <nav aria-label="Public" className="hidden items-center gap-1 md:flex">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={linkCls}>
                {l.label}
              </NavLink>
            ))}
            <span className="mx-2 h-5 w-px bg-slate-200" aria-hidden="true" />
            {authLinks}
          </nav>
          <button
            type="button"
            className="btn-icon md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="public-mobile-nav"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X aria-hidden="true" size={20} /> : <Menu aria-hidden="true" size={20} />}
          </button>
        </div>
        {open && (
          <nav id="public-mobile-nav" aria-label="Public mobile" className="border-t border-slate-100 bg-white px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1" onClick={() => setOpen(false)}>
              {LINKS.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.end} className={linkCls}>
                  {l.label}
                </NavLink>
              ))}
              <div className="mt-2 flex items-center gap-2">{authLinks}</div>
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <BrandLink />
            <p className="mt-2 max-w-sm text-sm text-ink-subtle">DSA practice, interview preparation, resume building and placement readiness in one workspace.</p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Link to="/" className="text-ink-muted hover:text-ink">Home</Link>
            <Link to="/about" className="text-ink-muted hover:text-ink">About</Link>
            <Link to="/login" className="text-ink-muted hover:text-ink">Login</Link>
            <Link to="/register" className="text-ink-muted hover:text-ink">Register</Link>
          </nav>
        </div>
        <p className="border-t border-slate-100 py-4 text-center text-xs text-ink-subtle">© {YEAR} CareerPath — Career Guidance Portal. Company and opportunity data shown is sample data.</p>
      </footer>
    </div>
  );
}
