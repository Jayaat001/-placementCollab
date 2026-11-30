import { useId } from "react";
import { AlertCircle } from "lucide-react";

/**
 * Labelled input / textarea / select with inline error.
 * as: "input" | "textarea" | "select"; options for select: [{value,label}] | string[]
 */
export default function FormField({ label, name, error, hint, as = "input", options = [], className = "", required, id: idProp, children, ...rest }) {
  const autoId = useId();
  const id = idProp || `${name || "field"}-${autoId}`;
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? errorId : null, hint ? hintId : null].filter(Boolean).join(" ") || undefined;
  const common = {
    id,
    name,
    required,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy,
    className: `input ${error ? "input-error" : ""} ${as === "textarea" ? "min-h-[96px] resize-y" : ""}`,
    ...rest,
  };
  let control;
  if (as === "textarea") control = <textarea {...common} />;
  else if (as === "select")
    control = (
      <select {...common}>
        {children}
        {options.map((o) => {
          const opt = typeof o === "string" ? { value: o, label: o } : o;
          return (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          );
        })}
      </select>
    );
  else control = <input {...common} />;

  return (
    <div className={className}>
      <label htmlFor={id} className="label">
        {label}
        {required && (
          <span className="text-red-600" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {control}
      {hint && !error && (
        <p id={hintId} className="mt-1 text-xs text-ink-subtle">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="field-error">
          <AlertCircle aria-hidden="true" size={13} /> {error}
        </p>
      )}
    </div>
  );
}
