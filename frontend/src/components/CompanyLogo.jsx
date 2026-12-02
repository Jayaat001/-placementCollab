import { colorFor, monogram } from "../utils/color";

const SIZES = {
  sm: "h-8 w-8 rounded-lg text-[11px]",
  md: "h-11 w-11 rounded-xl text-sm",
  lg: "h-14 w-14 rounded-2xl text-base",
  xl: "h-16 w-16 rounded-2xl text-lg",
};

/** Monogram "logo" for a (fictional) company, coloured deterministically from its name. */
export default function CompanyLogo({ name = "", size = "md", className = "" }) {
  const c = colorFor(name);
  return (
    <span
      aria-hidden="true"
      className={`relative flex shrink-0 select-none items-center justify-center overflow-hidden font-bold tracking-tight shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12),0_1px_2px_rgba(15,23,42,0.12)] ${SIZES[size] || SIZES.md} ${className}`}
      style={{ backgroundColor: c.bg, color: c.fg }}
    >
      <span className="absolute inset-0 bg-gradient-to-br from-white/15 to-transparent" />
      <span className="relative">{monogram(name)}</span>
    </span>
  );
}
