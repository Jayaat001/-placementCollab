/** Circular percentage indicator. Colour follows the score band; the number is always shown as text. */
import { scoreTone } from "../utils/color";

export default function ScoreRing({ value = 0, size = 72, stroke = 7, label, sublabel, color, className = "" }) {
  const pct = Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (pct / 100) * c;
  const fill = color || scoreTone(pct);
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label || "Score"}
      aria-valuetext={`${pct}%`}
      className={`relative inline-flex shrink-0 items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E8ECF3" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={fill}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 600ms ease-out" }}
        />
      </svg>
      <span aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="font-semibold tabular-nums tracking-tight text-ink" style={{ fontSize: Math.max(12, size * 0.24) }}>
          {pct}%
        </span>
        {sublabel && <span className="mt-1 text-[10px] font-medium uppercase tracking-wide text-ink-subtle">{sublabel}</span>}
      </span>
    </div>
  );
}
