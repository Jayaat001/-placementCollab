import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown, LogOut, Settings, UserRound } from "lucide-react";
import Avatar from "./Avatar";
import { ROLE_LABELS } from "../utils/format";

export default function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);
  const buttonRef = useRef(null);
  const menuId = useId();
  const base = `/${user?.role}`;

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const itemCls =
    "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink-muted hover:bg-slate-100 hover:text-ink focus-visible:bg-slate-100 focus-visible:outline-none";

  return (
    <div className="relative" ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-1.5 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:pr-2"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`Account menu for ${user?.name || "user"}`}
        onClick={() => setOpen((o) => !o)}
      >
        <Avatar user={user} size={32} ring={false} />
        <span className="hidden text-left leading-tight md:block">
          <span className="block max-w-[150px] truncate text-[13px] font-semibold text-ink">{user?.name}</span>
          <span className="block text-[11.5px] text-ink-subtle">{ROLE_LABELS[user?.role] || user?.role}</span>
        </span>
        <ChevronDown aria-hidden="true" size={15} className={`hidden text-ink-faint transition-transform sm:block ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div id={menuId} role="menu" className="absolute right-0 z-30 mt-2 w-60 animate-fade-up rounded-xl border border-line bg-white p-1.5 shadow-pop">
          <div className="flex items-center gap-3 border-b border-line px-3 pb-3 pt-2">
            <Avatar user={user} size={36} ring={false} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-ink">{user?.name}</p>
              <p className="truncate text-xs text-ink-subtle">{user?.email}</p>
            </div>
          </div>
          <div className="pt-1.5">
            {user?.role !== "admin" && (
              <Link role="menuitem" to={`${base}/profile`} className={itemCls} onClick={() => setOpen(false)}>
                <UserRound aria-hidden="true" size={16} /> My profile
              </Link>
            )}
            <Link role="menuitem" to={`${base}/settings`} className={itemCls} onClick={() => setOpen(false)}>
              <Settings aria-hidden="true" size={16} /> Settings
            </Link>
            <div className="my-1 border-t border-line" />
            <button role="menuitem" type="button" className={`${itemCls} text-red-600 hover:bg-red-50 hover:text-red-700`} onClick={onLogout}>
              <LogOut aria-hidden="true" size={16} /> Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
