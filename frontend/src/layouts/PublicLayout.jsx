import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { ArrowRight, Menu, X } from "lucide-react";
import { BrandIcon } from "../config/navConfig";
import { dashboardPathFor, useAuth } from "../context/AuthContext";

const YEAR = new Date().getFullYear();

const LINKS = [
  { to: "/", label: "Home", end: true },
  { to: "/about", label: "About" },
];

const FOOTER_COLUMNS = [
  {
    title: "Product",
    links: [
      { to: "/#features", label: "Features" },
      { to: "/#how-it-works", label: "How it works" },
      { to: "/#roles", label: "Who it's for" },
    ],
  },
  {
    title: "Company",
    links: [
      { to: "/", label: "Home" },
      { to: "/about", label: "About" },
    ],
  },
  {
    title: "Account",
    links: [
      { to: "/login", label: "Login" },
      { to: "/register", label: "Register" },
      { to: "/forgot-password", label: "Reset password" },
    ],
  },
];

export function BrandLink({ dark = false }) {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-b from-primary-400 to-primary text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_4px_10px_-2px_rgba(37,84,232,0.45)]">
        <BrandIcon aria-hidden="true" size={18} />
      </span>
      <span className={`text-[17px] font-semibold tracking-tight ${dark ? "text-white" : "text-ink"}`}>CareerPath</span>
    </Link>
  );
}

export default function PublicLayout() {
  const { isAuthenticated, user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Smooth-scroll to in-page anchors (/#features) after navigation
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    const el = document.getElementById(hash.slice(1));
    if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [pathname, hash]);

  const linkCls = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
      isActive ? "text-ink" : "text-ink-subtle hover:text-ink"
    }`;

  const authLinks = isAuthenticated ? (
    <Link to={dashboardPathFor(user?.role)} className="btn-primary">
      Go to dashboard <ArrowRight aria-hidden="true" size={15} />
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
    <div className="flex min-h-screen flex-col bg-white">
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md transition-colors ${scrolled || open ? "border-line bg-white/80" : "border-transparent bg-white/60"}`}
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <BrandLink />
          <nav aria-label="Public" className="hidden items-center gap-1 md:flex">
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={linkCls}>
                {l.label}
              </NavLink>
            ))}
            <span className="mx-2 h-5 w-px bg-line" aria-hidden="true" />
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
          <nav id="public-mobile-nav" aria-label="Public mobile" className="border-t border-line bg-white px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1" onClick={() => setOpen(false)}>
              {LINKS.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.end} className={linkCls}>
                  {l.label}
                </NavLink>
              ))}
              <div className="mt-2 flex items-center gap-2 border-t border-line pt-3">{authLinks}</div>
            </div>
          </nav>
        )}
      </header>

      <main id="main-content" className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.3fr_3fr]">
          <div>
            <BrandLink />
            <p className="mt-3 max-w-xs text-sm leading-6 text-ink-subtle">
              DSA practice, interview preparation, aptitude tests, resume building and placement tracking in one workspace.
            </p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title}>
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink">{col.title}</p>
                <ul className="mt-3 space-y-2.5">
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link to={l.to} className="rounded text-sm text-ink-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-ink-subtle sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>© {YEAR} CareerPath — Career Guidance Portal.</p>
            <p>Company and opportunity data shown is sample data. Nothing is sent to real employers.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
