export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_RE = /^[0-9+\- ]{7,15}$/;

export const isEmail = (v) => EMAIL_RE.test(String(v || "").trim());

/** Mirrors the server's profile rules so users see errors before submitting. */
export const validateProfile = (p) => {
  const errors = {};
  if (!String(p.name || "").trim()) errors.name = "Name is required";
  if (p.graduationYear !== "" && p.graduationYear != null) {
    const s = String(p.graduationYear).trim();
    const n = Number(s);
    if (!/^\d{4}$/.test(s) || n < 1990 || n > 2100) errors.graduationYear = "Enter a 4-digit year between 1990 and 2100";
  }
  if (p.phone && !PHONE_RE.test(String(p.phone).trim())) errors.phone = "Phone must be 7–15 digits (+, - and spaces allowed)";
  return errors;
};
