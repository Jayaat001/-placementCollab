import { useEffect, useId, useRef, useState } from "react";
import { Search, X } from "lucide-react";

/** Debounced search input. Calls `onSearch(value)` after `delay` ms of inactivity. */
export default function SearchBar({ value = "", onSearch, delay = 350, label = "Search", placeholder = "Search…", className = "" }) {
  const id = useId();
  const [text, setText] = useState(value);
  const lastEmitted = useRef(value);
  const onSearchRef = useRef(onSearch);
  useEffect(() => {
    onSearchRef.current = onSearch;
  });

  useEffect(() => {
    if (text === lastEmitted.current) return undefined;
    const t = setTimeout(() => {
      lastEmitted.current = text;
      onSearchRef.current?.(text.trim());
    }, delay);
    return () => clearTimeout(t);
  }, [text, delay]);

  const clear = () => {
    setText("");
    lastEmitted.current = "";
    onSearchRef.current?.("");
  };

  return (
    <div className={`relative ${className}`}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search aria-hidden="true" size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        id={id}
        type="search"
        className="input pl-9 pr-9"
        placeholder={placeholder}
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {text && (
        <button type="button" onClick={clear} aria-label="Clear search" className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <X aria-hidden="true" size={15} />
        </button>
      )}
    </div>
  );
}
