import { useCallback, useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { Menu } from "lucide-react";
import { MobileDrawer, Sidebar } from "../components/Sidebar";
import UserMenu from "../components/UserMenu";
import { findNavItem } from "../config/navConfig";
import { useAuth } from "../context/AuthContext";
import { STORAGE_KEYS, readJSON, writeJSON } from "../utils/storage";
import { toast } from "../components/Toast";

/** Authenticated layout: left sidebar driven by navConfig + compact top utility bar. */
export default function AppShell({ role: roleProp }) {
  const { user, logout } = useAuth();
  const role = roleProp || user?.role;
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(() => readJSON(STORAGE_KEYS.sidebarCollapsed, false) === true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const mainRef = useRef(null);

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

  const handleLogout = () => {
    logout();
    toast.success("You have been logged out");
    navigate("/login", { replace: true });
  };

  const current = findNavItem(role, location.pathname);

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
      <Sidebar role={role} collapsed={collapsed} onToggleCollapse={toggleCollapse} />
      <MobileDrawer role={role} open={drawerOpen} onClose={closeDrawer} panelRef={drawerRef} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur sm:px-6">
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
          <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink-muted" aria-live="polite">
            {current?.label || "Career Guidance Portal"}
          </p>
          <UserMenu user={user} onLogout={handleLogout} />
        </header>
        <main id="main-content" ref={mainRef} tabIndex={-1} className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
