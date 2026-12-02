const DAY = 24 * 60 * 60 * 1000;

const toDate = (iso) => {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** Whole days from now until `iso` (ceil). Negative once passed; null when invalid. */
export const daysUntil = (iso, now = Date.now()) => {
  const d = toDate(iso);
  if (!d) return null;
  return Math.ceil((d.getTime() - now) / DAY);
};

/**
 * Deadline descriptor used by DeadlinePill and job cards.
 * → { state: "closed"|"urgent"|"soon"|"open"|"unknown", label, days }
 */
export const deadlineInfo = (iso, { closed = false, now = Date.now() } = {}) => {
  const d = toDate(iso);
  if (!d) return { state: "unknown", label: "No deadline", days: null };
  const ms = d.getTime() - now;
  if (closed || ms < 0) return { state: "closed", label: "Closed", days: null };
  const hours = Math.floor(ms / (60 * 60 * 1000));
  const days = Math.ceil(ms / DAY);
  if (hours < 24) return { state: "urgent", label: hours <= 1 ? "Closes within the hour" : `Closes in ${hours} hours`, days: 0 };
  if (days <= 2) return { state: "urgent", label: `Closes in ${days} day${days === 1 ? "" : "s"}`, days };
  if (days <= 7) return { state: "soon", label: `Closes in ${days} days`, days };
  return { state: "open", label: `Closes in ${days} days`, days };
};

/** "3 days ago", "just now", "in 2 days" */
export const relativeTime = (iso, now = Date.now()) => {
  const d = toDate(iso);
  if (!d) return "";
  const diff = d.getTime() - now;
  const abs = Math.abs(diff);
  const fmt = (n, unit) => {
    const v = Math.round(n);
    const u = `${unit}${v === 1 ? "" : "s"}`;
    return diff < 0 ? `${v} ${u} ago` : `in ${v} ${u}`;
  };
  if (abs < 60 * 1000) return "just now";
  if (abs < 60 * 60 * 1000) return fmt(abs / 60000, "minute");
  if (abs < DAY) return fmt(abs / 3600000, "hour");
  if (abs < 30 * DAY) return fmt(abs / DAY, "day");
  if (abs < 365 * DAY) return fmt(abs / (30 * DAY), "month");
  return fmt(abs / (365 * DAY), "year");
};

/** 754 → "12m 34s" */
export const formatDuration = (sec) => {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h) return `${h}h ${m}m`;
  if (m) return `${m}m ${String(r).padStart(2, "0")}s`;
  return `${r}s`;
};

/** 754 → "12:34" (timer display) */
export const formatClock = (sec) => {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${r}` : `${String(m).padStart(2, "0")}:${r}`;
};

/** ISO → "YYYY-MM-DD" for <input type="date"> (local date). */
export const toDateInput = (iso) => {
  const d = toDate(iso);
  if (!d) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** "YYYY-MM-DD" → ISO at 23:59:59 local time (deadlines close at end of day). */
export const fromDateInput = (value, { endOfDay = true } = {}) => {
  if (!value) return null;
  const [y, m, d] = String(value).split("-").map(Number);
  if (!y || !m || !d) return null;
  const date = endOfDay ? new Date(y, m - 1, d, 23, 59, 59) : new Date(y, m - 1, d, 9, 0, 0);
  return date.toISOString();
};
