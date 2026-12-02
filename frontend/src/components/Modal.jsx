import { useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import useDialogFocus from "../hooks/useDialogFocus";

const WIDTHS = { sm: "sm:max-w-md", md: "sm:max-w-lg", lg: "sm:max-w-2xl", xl: "sm:max-w-4xl" };

/** Accessible dialog: focus trap, Esc closes, focus is restored to the opener. Bottom sheet on mobile. */
export default function Modal({ open, onClose, title, description, icon: Icon, children, footer, size = "md", initialFocusRef }) {
  const titleId = useId();
  const descId = useId();
  const panelRef = useRef(null);
  const bodyRef = useRef(null);
  const onCloseRef = useDialogFocus(open, panelRef, { onClose, initialFocusRef, bodyRef });

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 animate-fade-in bg-navy-950/45 backdrop-blur-[2px]" aria-hidden="true" onClick={() => onCloseRef.current?.()} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={`relative flex max-h-[92vh] w-full ${WIDTHS[size] || WIDTHS.md} animate-scale-in flex-col rounded-t-2xl border border-line bg-white shadow-pop focus:outline-none sm:rounded-2xl`}
      >
        <div className="flex items-start justify-between gap-4 px-5 pb-3 pt-5 sm:px-6">
          <div className="flex min-w-0 items-start gap-3">
            {Icon && (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary ring-1 ring-inset ring-primary-100">
                <Icon aria-hidden="true" size={19} />
              </span>
            )}
            <div className="min-w-0">
              <h2 id={titleId} className="text-[17px] font-semibold text-ink">
                {title}
              </h2>
              {description && (
                <p id={descId} className="mt-0.5 text-sm text-ink-subtle">
                  {description}
                </p>
              )}
            </div>
          </div>
          <button type="button" className="btn-icon -mr-2 -mt-1" onClick={() => onCloseRef.current?.()} aria-label="Close dialog">
            <X aria-hidden="true" size={18} />
          </button>
        </div>
        <div ref={bodyRef} className="scrollbar-thin overflow-y-auto px-5 py-3 sm:px-6">
          {children}
        </div>
        {footer && <div className="mt-2 flex flex-wrap justify-end gap-2 rounded-b-2xl border-t border-line bg-slate-50/70 px-5 py-3.5 sm:px-6">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}
