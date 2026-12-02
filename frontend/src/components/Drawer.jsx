import { useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import useDialogFocus from "../hooks/useDialogFocus";

const WIDTHS = { sm: "max-w-sm", md: "max-w-md", lg: "max-w-xl", xl: "max-w-2xl" };

/** Right-hand slide-over panel with the same focus/Escape behaviour as Modal. */
export default function Drawer({ open, onClose, title, description, header, children, footer, size = "md", initialFocusRef }) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef(null);
  const bodyRef = useRef(null);
  const onCloseRef = useDialogFocus(open, panelRef, { onClose, initialFocusRef, bodyRef });

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 animate-fade-in bg-navy-950/40 backdrop-blur-[1px]" aria-hidden="true" onClick={() => onCloseRef.current?.()} data-testid="drawer-backdrop" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={`absolute inset-y-0 right-0 flex w-full ${WIDTHS[size] || WIDTHS.md} animate-slide-in-right flex-col border-l border-line bg-white shadow-pop focus:outline-none`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            {header}
            <h2 id={titleId} className={header ? "sr-only" : "text-[17px] font-semibold text-ink"}>
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-0.5 text-sm text-ink-subtle">
                {description}
              </p>
            )}
          </div>
          <button type="button" className="btn-icon -mr-2" onClick={() => onCloseRef.current?.()} aria-label="Close panel">
            <X aria-hidden="true" size={18} />
          </button>
        </div>
        <div ref={bodyRef} className="scrollbar-thin flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {children}
        </div>
        {footer && <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-slate-50/70 px-5 py-3.5 sm:px-6">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}
