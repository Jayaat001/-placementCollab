import { NavLink } from "react-router-dom";
import { ChevronsLeft, ChevronsRight, X } from "lucide-react";
import Avatar from "./Avatar";
import { BrandIcon, ROLE_WORKSPACE, navGroups } from "../config/navConfig";
import { useAuth } from "../context/AuthContext";
import { ROLE_LABELS } from "../utils/format";

function CountBadge({ value, collapsed }) {
  if (!value) return null;
  if (collapsed) return <span aria-hidden="true" className="absolute right-2 top-2 h-2 w-2 rounded-full bg-primary-400 ring-2 ring-navy" />;
  return (
    <span aria-hidden="true" className="ml-auto rounded-full bg-white/10 px-2 py-px text-[11px] font-semibold tabular-nums text-slate-200 group-aria-[current=page]:bg-primary group-aria-[current=page]:text-white">
      {value > 99 ? "99+" : value}
    </span>
  );
}

function NavItems({ role, collapsed, onNavigate, counts = {} }) {
  const groups = navGroups[role] || [];
  return (
    <div className={collapsed ? "space-y-3" : "space-y-5"}>
      {groups.map((group, gi) => (
        <div key={group.label}>
          {collapsed ? (
            gi > 0 && <div aria-hidden="true" className="mx-3 mb-3 border-t border-white/10" />
          ) : (
            <p className="mb-1.5 px-3 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">{group.label}</p>
          )}
          <ul className="space-y-0.5">
            {group.items.map(({ label, to, icon: Icon, badge }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  onClick={onNavigate}
                  data-tooltip={collapsed ? label : undefined}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 ${
                      collapsed ? "has-tooltip justify-center py-2.5" : ""
                    } ${isActive ? "bg-white/[0.08] text-white" : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-100"}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && <span aria-hidden="true" className="absolute inset-y-1.5 left-0 w-[3px] rounded-r-full bg-primary-400" />}
                      <Icon aria-hidden="true" size={18} strokeWidth={isActive ? 2.1 : 1.85} className={`shrink-0 ${isActive ? "text-primary-300" : "text-slate-500 group-hover:text-slate-300"}`} />
                      <span className={collapsed ? "sr-only" : "truncate"}>{label}</span>
                      {badge && <CountBadge value={counts[badge]} collapsed={collapsed} />}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function Brand({ collapsed }) {
  return (
    <div className={`flex items-center gap-2.5 ${collapsed ? "justify-center" : ""}`}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-b from-primary-400 to-primary text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_4px_12px_-2px_rgba(37,84,232,0.6)]">
        <BrandIcon aria-hidden="true" size={18} />
      </span>
      {!collapsed && (
        <span className="leading-tight">
          <span className="block text-[15px] font-semibold tracking-tight text-white">CareerPath</span>
          <span className="block text-[11px] font-medium text-slate-400">Career Guidance Portal</span>
        </span>
      )}
    </div>
  );
}

function UserCard({ collapsed, role }) {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <div className={`flex items-center gap-3 rounded-xl ${collapsed ? "justify-center p-1" : "bg-white/[0.04] p-2.5 ring-1 ring-inset ring-white/[0.06]"}`}>
      <Avatar user={user} size={34} ring={false} />
      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <p className="truncate text-[13px] font-semibold text-white">{user.name}</p>
          <p className="truncate text-[11.5px] text-slate-400">{ROLE_WORKSPACE[role] || ROLE_LABELS[role]}</p>
        </div>
      )}
    </div>
  );
}

/** Desktop sidebar (lg and up) with collapse to an icon rail. */
export function Sidebar({ role, collapsed, onToggleCollapse, counts }) {
  return (
    <aside
      className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-navy-950 bg-navy text-white transition-[width] duration-200 lg:flex ${collapsed ? "w-[76px]" : "w-[260px]"}`}
      aria-label="Sidebar"
    >
      <div className={`flex h-16 items-center ${collapsed ? "justify-center px-2" : "px-5"}`}>
        <Brand collapsed={collapsed} />
      </div>
      <nav aria-label="Primary" className={`scrollbar-dark flex-1 px-3 pb-4 pt-3 ${collapsed ? "overflow-visible" : "overflow-y-auto"}`}>
        <NavItems role={role} collapsed={collapsed} counts={counts} />
      </nav>
      <div className="space-y-2 border-t border-white/[0.07] p-3">
        <UserCard collapsed={collapsed} role={role} />
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          data-tooltip={collapsed ? "Expand sidebar" : undefined}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-slate-400 transition-colors hover:bg-white/[0.05] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300 ${
            collapsed ? "has-tooltip justify-center" : ""
          }`}
        >
          {collapsed ? <ChevronsRight aria-hidden="true" size={18} /> : <ChevronsLeft aria-hidden="true" size={18} />}
          {!collapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
}

/** Mobile/tablet off-canvas drawer. Rendered only while open. */
export function MobileDrawer({ role, open, onClose, panelRef, counts }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 lg:hidden">
      <div className="absolute inset-0 animate-fade-in bg-navy-950/60" aria-hidden="true" onClick={onClose} data-testid="drawer-overlay" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className="absolute inset-y-0 left-0 flex w-[288px] max-w-[85vw] animate-slide-in-left flex-col bg-navy text-white shadow-pop"
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Brand collapsed={false} />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </div>
        <nav aria-label="Mobile primary" className="scrollbar-dark flex-1 overflow-y-auto px-3 pb-4 pt-2">
          <NavItems role={role} collapsed={false} onNavigate={onClose} counts={counts} />
        </nav>
        <div className="border-t border-white/[0.07] p-3">
          <UserCard collapsed={false} role={role} />
        </div>
      </div>
    </div>
  );
}

export default Sidebar;
