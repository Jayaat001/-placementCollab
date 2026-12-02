import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useNavigate } from "react-router-dom";
import { CircleHelp, Menu, Search } from "lucide-react";
import { MobileDrawer, Sidebar } from "../components/Sidebar";
import UserMenu from "../components/UserMenu";
import Breadcrumbs from "../components/shell/Breadcrumbs";
import CommandPalette from "../components/shell/CommandPalette";
import NotificationsMenu from "../components/shell/NotificationsMenu";
import { useAuth } from "../context/AuthContext";
import { getStudentDashboard } from "../services/dashboardService";
import { APPLICATIONS_CHANGED, getUpdates } from "../services/placementService";
import { STORAGE_KEYS, readJSON, writeJSON } from "../utils/storage";
import { toast } from "../components/Toast";

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || "");

/** Live counts for the shell (sidebar badges + notifications). Students only; failures are silent. */
function useShellData(role) {
  const [state, setState] = useState({ applications: 0, deadlines: [], updates: [], loading: role === "student" });
  useEffect(() => {
    if (role !== "student") return undefined;
    let active = true;
    const load = () =>
      getStudentDashboard()
        .then((d) => {
          if (!active || !d) return;
          setState((s) => ({
            ...s,
            applications: Number(d.placement?.tracked) || 0,
            deadlines: Array.isArray(d.upcomingDeadlines) ? d.upcomingDeadlines : [],
            loading: false,
          }));
        })
        .catch(() => active && setState((s) => ({ ...s, loading: false })));
    // Recruiter updates for the bell (v3). Optional: failures are silent.
    const loadUpdates = () =>
      Promise.resolve()
        .then(() => getUpdates(20))
        .then((updates) => active && setState((s) => ({ ...s, updates: Array.isArray(updates) ? updates : [] })))
        .catch(() => {});
    const loadAll = () => {
      load();
      loadUpdates();
    };
    loadAll();
    // Pick up recruiter changes when the student comes back to the tab
    const onVisible = () => document.visibilityState === "visible" && loadUpdates();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(APPLICATIONS_CHANGED, loadAll);
    return () => {
      active = false;
      window.removeEventListener(APPLICATIONS_CHANGED, loadAll);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [role]);
  return state;
}

/** Authenticated layout: grouped sidebar driven by navConfig + header with breadcrumbs, search, notifications. */
export default function AppShell({ role: roleProp }) {
  const { user, logout } = useAuth();
  const role = roleProp || user?.role;
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(() => readJSON(STORAGE_KEYS.sidebarCollapsed, false) === true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const drawerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const mainRef = useRef(null);
  const shell = useShellData(role);
  const counts = { applications: shell.applications };

  const toggleCollapse = () => {
    setCollapsed((c) => {
      writeJSON(STORAGE_KEYS.sidebarCollapsed, !c);
      return !c;
    });
  };

  const closeDrawer = useCallback(() => {
    setDrawerOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  // Ctrl/Cmd+K opens the command palette
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // Drawer: focus first link, Esc closes, Tab is trapped
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const panel = drawerRef.current;
    const focusables = () => Array.from(panel?.querySelectorAll("a[href], button:not([disabled])") || []);
    (panel?.querySelector("a[href]") || focusables()[0])?.focus();
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeDrawer();
      } else if (e.key === "Tab") {
        const nodes = focusables();
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen, closeDrawer]);

  // Scroll to top on route change
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  const handleLogout = () => {
    logout();
    toast.success("You have been logged out");
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-canvas">
      <a
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          mainRef.current?.focus();
        }}
        className="sr-only z-50 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-primary shadow focus:not-sr-only focus:fixed focus:left-3 focus:top-3"
      >
        Skip to content
      </a>
      <Sidebar role={role} collapsed={collapsed} onToggleCollapse={toggleCollapse} counts={counts} />
      <MobileDrawer role={role} open={drawerOpen} onClose={closeDrawer} panelRef={drawerRef} counts={counts} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-line bg-white/85 px-3 backdrop-blur-md supports-[backdrop-filter]:bg-white/75 sm:gap-3 sm:px-6">
          <button
            ref={menuButtonRef}
            type="button"
            className="btn-icon lg:hidden"
            aria-label="Open navigation menu"
            aria-expanded={drawerOpen}
            onClick={() => setDrawerOpen(true)}
          >
            <Menu aria-hidden="true" size={20} />
          </button>
          <div className="min-w-0 flex-1" aria-live="polite">
            <Breadcrumbs role={role} />
          </div>
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="hidden h-9 w-56 items-center gap-2 rounded-lg border border-line bg-slate-50/80 px-3 text-sm text-ink-faint transition-colors hover:border-line-strong hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:flex xl:w-72"
            aria-label="Search pages"
            aria-keyshortcuts={isMac ? "Meta+K" : "Control+K"}
          >
            <Search aria-hidden="true" size={15} />
            <span className="flex-1 text-left">Search pages…</span>
            <span className="kbd">{isMac ? "⌘" : "Ctrl"}</span>
            <span className="kbd">K</span>
          </button>
          <button type="button" className="btn-icon md:hidden" aria-label="Search pages" onClick={() => setPaletteOpen(true)}>
            <Search aria-hidden="true" size={19} />
          </button>
          <Link to="/about" className="btn-icon hidden sm:inline-flex" aria-label="Help and about CareerPath" title="Help & about">
            <CircleHelp aria-hidden="true" size={19} />
          </Link>
          <NotificationsMenu role={role} deadlines={shell.deadlines} updates={shell.updates} loading={shell.loading} />
          <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-line sm:block" />
          <UserMenu user={user} onLogout={handleLogout} />
        </header>
        <main id="main-content" ref={mainRef} tabIndex={-1} className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
      {paletteOpen && <CommandPalette role={role} open onClose={() => setPaletteOpen(false)} />}
    </div>
  );
}
