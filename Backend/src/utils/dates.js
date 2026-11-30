// Date bucketing helpers. All buckets are UTC days / months, matching
// MongoDB's $dateToString default timezone.

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DAY_MS = 24 * 60 * 60 * 1000;

const dayKey = (d) => new Date(d).toISOString().slice(0, 10);
const monthKey = (d) => new Date(d).toISOString().slice(0, 7);

const startOfUTCDay = (d = new Date()) => {
  const x = new Date(d);
  return new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate()));
};

// Oldest first, including today
const lastNDays = (n, now = new Date()) => {
  const today = startOfUTCDay(now);
  return Array.from({ length: n }, (_, i) => new Date(today.getTime() - (n - 1 - i) * DAY_MS));
};

// First day of each of the last n months (oldest first, incl. current)
const lastNMonths = (n, now = new Date()) => {
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  return Array.from({ length: n }, (_, i) => new Date(Date.UTC(y, m - (n - 1 - i), 1)));
};

module.exports = { DAY_NAMES, DAY_MS, dayKey, monthKey, startOfUTCDay, lastNDays, lastNMonths };
