import { useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { CornerDownLeft, Search } from "lucide-react";
import { navGroups } from "../../config/navConfig";
import useDialogFocus from "../../hooks/useDialogFocus";

const matches = (item, group, q) => {
  if (!q) return true;
  const hay = `${item.label} ${group} ${item.keywords || ""}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
};

/** Ctrl/Cmd+K palette that jumps to any page in the current role's navigation. Mount it only while open. */
export default function CommandPalette({ role, open, onClose }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const panelRef = useRef(null);
  const inputRef = useRef(null);
  const listId = useId();
  useDialogFocus(open, panelRef, { onClose, initialFocusRef: inputRef });

  const results = useMemo(
    () =>
      (navGroups[role] || []).flatMap((g) =>
        g.items.filter((i) => matches(i, g.label, query.trim())).map((i, idx) => ({ ...i, group: g.label, firstInGroup: idx === 0 }))
      ),
    [role, query]
  );

  if (!open) return null;

  const go = (item) => {
    if (!item) return;
    onClose();
    navigate(item.to);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (results.length ? (a + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (results.length ? (a - 1 + results.length) % results.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(results[active]);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]">
      <div className="absolute inset-0 animate-fade-in bg-navy-950/45 backdrop-blur-[2px]" aria-hidden="true" onClick={onClose} />
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label="Search pages" className="relative w-full max-w-xl animate-scale-in overflow-hidden rounded-2xl border border-line bg-white shadow-pop">
        <div className="flex items-center gap-3 border-b border-line px-4">
          <Search aria-hidden="true" size={18} className="shrink-0 text-ink-faint" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
            aria-label="Search pages"
            placeholder="Search pages…"
            className="h-14 w-full bg-transparent text-[15px] text-ink placeholder:text-ink-faint focus:outline-none"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
          />
          <span className="kbd hidden sm:inline-flex">Esc</span>
        </div>
        <ul id={listId} role="listbox" aria-label="Pages" className="scrollbar-thin max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-ink-subtle">No pages match “{query}”.</li>}
          {results.map((item, idx) => {
            const Icon = item.icon;
            const header = item.firstInGroup ? item.group : null;
            const isActive = idx === active;
            return (
              <li key={item.to} role="presentation">
                {header && <p className="px-3 pb-1 pt-2.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink-faint">{header}</p>}
                <div
                  id={`${listId}-${idx}`}
                  role="option"
                  aria-selected={isActive}
                  tabIndex={-1}
                  onMouseMove={() => setActive(idx)}
                  onClick={() => go(item)}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${isActive ? "bg-primary-50 text-primary-800" : "text-ink"}`}
                >
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ring-1 ring-inset ${isActive ? "bg-white text-primary ring-primary-100" : "bg-slate-50 text-ink-subtle ring-line"}`}>
                    <Icon aria-hidden="true" size={16} />
                  </span>
                  <span className="flex-1 font-medium">{item.label}</span>
                  {isActive && <CornerDownLeft aria-hidden="true" size={15} className="text-primary" />}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center gap-4 border-t border-line bg-slate-50/70 px-4 py-2.5 text-xs text-ink-subtle">
          <span className="flex items-center gap-1.5">
            <span className="kbd">↑</span>
            <span className="kbd">↓</span> to navigate
          </span>
          <span className="flex items-center gap-1.5">
            <span className="kbd">↵</span> to open
          </span>
        </div>
      </div>
    </div>,
    document.body
  );
}
