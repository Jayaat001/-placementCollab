// Safe localStorage helpers. localStorage only holds: the session (token + user),
// UI prefs, the resume draft and the general user's "recently viewed" list.
export const STORAGE_KEYS = {
  token: "token",
  user: "user",
  sidebarCollapsed: "ui.sidebarCollapsed",
  applicationsView: "ui.applicationsView",
  resumeDraft: "resume.draft",
  recentlyViewed: "user.recentlyViewed",
  updatesLastSeen: "ui.updatesLastSeen",
  dsaLanguage: "ui.dsaLanguage",
};

export const readJSON = (key, fallback = null) => {
  try {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
};

export const writeJSON = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable or full — ignore */
  }
};

export const removeKey = (key) => {
  try {
    localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
};

/** Clear local UI preferences / caches (never the session). */
export const clearLocalPreferences = () => {
  removeKey(STORAGE_KEYS.sidebarCollapsed);
  removeKey(STORAGE_KEYS.applicationsView);
  removeKey(STORAGE_KEYS.resumeDraft);
  removeKey(STORAGE_KEYS.recentlyViewed);
  removeKey(STORAGE_KEYS.updatesLastSeen);
  removeKey(STORAGE_KEYS.dsaLanguage);
};

const MAX_RECENT = 6;

/** Record a recently viewed resource ({ key, type, title, subtitle?, link }). */
export const addRecentlyViewed = (item) => {
  const list = readJSON(STORAGE_KEYS.recentlyViewed, []);
  const safe = Array.isArray(list) ? list : [];
  const next = [
    { ...item, viewedAt: new Date().toISOString() },
    ...safe.filter((i) => i && i.key !== item.key),
  ].slice(0, MAX_RECENT);
  writeJSON(STORAGE_KEYS.recentlyViewed, next);
  return next;
};

export const getRecentlyViewed = () => {
  const list = readJSON(STORAGE_KEYS.recentlyViewed, []);
  return Array.isArray(list) ? list.filter((i) => i && i.key && i.title) : [];
};
