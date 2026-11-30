import { NavLink } from "react-router-dom";
import { PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { BrandIcon, ROLE_WORKSPACE, navConfig } from "../config/navConfig";

function NavItems({ role, collapsed, onNavigate }) {
  const items = navConfig[role] || [];
  return (
    <ul className="space-y-1">
      {items.map(({ label, to, icon: Icon }) => (
        <li key={to}>
          <NavLink
            to={to}
            onClick={onNavigate}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              `group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
                collapsed ? "justify-center" : ""
              } ${isActive ? "bg-primary text-white shadow-sm" : "text-slate-300 hover:bg-white/10 hover:text-white"}`
            }
          >
            <Icon aria-hidden="true" size={19} className="shrink-0" />
            <span className={collapsed ? "sr-only" : "truncate"}>{label}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  );
}

function Brand({ collapsed }) {
  return (
    <div className={`flex items-center gap-2.5 ${collapsed ? "justify-center" : ""}`}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
        <BrandIcon aria-hidden="true" size={19} />
      </span>
      {!collapsed && (
        <span className="leading-tight">
          <span className="block text-[15px] font-bold text-white">CareerPath</span>
          <span className="block text-[11px] font-medium text-slate-400">Career Guidance Portal</span>
        </span>
      )}
    </div>
  );
}

/** Desktop sidebar (lg and up) with collapse/expand. */
export function Sidebar({ role, collapsed, onToggleCollapse }) {
  return (
    <aside
      className={`sticky top-0 hidden h-screen shrink-0 flex-col bg-navy text-white transition-[width] duration-200 lg:flex ${collapsed ? "w-[76px]" : "w-64"}`}
      aria-label="Sidebar"
    >
      <div className={`flex h-16 items-center border-b border-white/10 ${collapsed ? "justify-center px-2" : "px-5"}`}>
        <Brand collapsed={collapsed} />
      </div>
      {!collapsed && <p className="px-5 pb-1 pt-5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{ROLE_WORKSPACE[role]}</p>}
      <nav aria-label="Primary" className={`flex-1 overflow-y-auto ${collapsed ? "px-3 pt-5" : "px-3 pt-2"}`}>
        <NavItems role={role} collapsed={collapsed} />
      </nav>
      <div className="border-t border-white/10 p-3">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
            collapsed ? "justify-center" : ""
          }`}
        >
          {collapsed ? <PanelLeftOpen aria-hidden="true" size={19} /> : <PanelLeftClose aria-hidden="true" size={19} />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
}

/** Mobile/tablet off-canvas drawer. Rendered only while open. */
export function MobileDrawer({ role, open, onClose, panelRef }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 lg:hidden">
      <div className="absolute inset-0 bg-navy-900/60" aria-hidden="true" onClick={onClose} data-testid="drawer-overlay" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-navy text-white shadow-pop"
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
          <Brand collapsed={false} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </div>
        <p className="px-5 pb-1 pt-5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{ROLE_WORKSPACE[role]}</p>
        <nav aria-label="Mobile primary" className="flex-1 overflow-y-auto px-3 pt-2">
          <NavItems role={role} collapsed={false} onNavigate={onClose} />
        </nav>
      </div>
    </div>
  );
}

export default Sidebar;
