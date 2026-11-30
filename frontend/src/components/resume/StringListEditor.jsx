import { useId, useState } from "react";
import { Plus, X } from "lucide-react";

/** Add/remove a list of short strings (skills, achievements, languages). */
export default function StringListEditor({ label, items, onChange, placeholder, singular = "item" }) {
  const id = useId();
  const [text, setText] = useState("");
  const add = () => {
    const parts = text
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .filter((s) => !items.includes(s));
    if (parts.length) onChange([...items, ...parts]);
    setText("");
  };
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          className="input"
          value={text}
          placeholder={placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <button type="button" className="btn-secondary shrink-0" onClick={add} disabled={!text.trim()}>
          <Plus aria-hidden="true" size={15} /> Add<span className="sr-only"> {singular}</span>
        </button>
      </div>
      {items.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2" aria-label={label}>
          {items.map((s, i) => (
            <li key={`${s}-${i}`} className="inline-flex items-center gap-1 rounded-full bg-primary-50 py-1 pl-3 pr-1 text-sm text-primary-700">
              {s}
              <button
                type="button"
                className="rounded-full p-0.5 hover:bg-primary-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                aria-label={`Remove ${singular} ${s}`}
                onClick={() => onChange(items.filter((_, idx) => idx !== i))}
              >
                <X aria-hidden="true" size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
