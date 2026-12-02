// Shared fixtures and helpers for the Career Guidance Portal E2E suite.
import fs from "node:fs";
import path from "node:path";
import { test as base, expect } from "@playwright/test";

export const API = "http://localhost:5000/api";
export const DEMO_PASSWORD = "Demo@123";
export const DEMO = {
  student: { email: "student@demo.dev", password: DEMO_PASSWORD, name: "Demo Student" },
  user: { email: "user@demo.dev", password: DEMO_PASSWORD, name: "Demo User" },
  admin: { email: "admin@demo.dev", password: DEMO_PASSWORD, name: "Demo Admin" },
};

/** Exact sidebar lists (label → path), in display order, grouped as in navConfig (PRD §5.3–5.5 + v2). */
export const SIDEBAR = {
  student: [
    // Overview
    ["Dashboard", "/student/dashboard"],
    ["My Progress", "/student/progress"],
    // Prepare
    ["DSA Practice", "/student/dsa"],
    ["Aptitude Practice", "/student/practice"],
    ["Interview Prep", "/student/interview"],
    ["Learning Hub", "/student/learning"],
    // Placements
    ["Jobs & Drives", "/student/jobs"],
    ["My Applications", "/student/applications"],
    ["Placement Prep", "/student/placement"],
    ["Resume Builder", "/student/resume"],
    // Account
    ["My Profile", "/student/profile"],
    ["Settings", "/student/settings"],
  ],
  user: [
    ["Dashboard", "/user/dashboard"],
    ["Jobs & Drives", "/user/jobs"],
    ["Career Resources", "/user/resources"],
    ["Learning Hub", "/user/learning"],
    ["Saved Resources", "/user/saved"],
    ["My Profile", "/user/profile"],
    ["Settings", "/user/settings"],
  ],
  admin: [
    ["Dashboard", "/admin/dashboard"],
    ["Analytics", "/admin/analytics"],
    ["Users", "/admin/users"],
    ["Students", "/admin/students"],
    ["DSA Questions", "/admin/dsa"],
    ["Interview Questions", "/admin/interview"],
    ["Practice Tests", "/admin/practice"],
    ["Learning Paths", "/admin/learning"],
    ["Placement Resources", "/admin/placement"],
    ["Jobs & Drives", "/admin/jobs"],
    ["Applications", "/admin/applications"],
    ["Settings", "/admin/settings"],
  ],
};

/** Sidebar group labels per role, in order. */
export const SIDEBAR_GROUPS = {
  student: ["Overview", "Prepare", "Placements", "Account"],
  user: ["Overview", "Explore", "Library", "Account"],
  admin: ["Overview", "People", "Content", "Placements", "Account"],
};

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/**
 * Text matchers for the sidebar links. A link may end with a live count badge
 * (e.g. "My Applications3"), so each label allows trailing digits / "99+".
 */
export const sidebarText = (role) => SIDEBAR[role].map(([l]) => new RegExp(`^${escapeRe(l)}(\\d+\\+?)?$`));

export const RESULTS_DIR = path.resolve(process.cwd(), "e2e-results");
export const SHOTS_DIR = path.join(RESULTS_DIR, "screenshots");
const ISSUES_FILE = path.join(RESULTS_DIR, "observed-issues.jsonl");

export const uniq = () => `${Date.now()}${Math.floor(Math.random() * 1000)}`;
export const e2eEmail = (tag = "u") => `e2e-${tag}-${uniq()}@e2e.test`;
export const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Full-page screenshot into e2e-results/screenshots/<name>.png */
export async function shot(page, name) {
  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  // let charts finish their entry animation
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(SHOTS_DIR, `${name}.png`), fullPage: true });
}

/** API login (node side) → { token, user }. */
export async function apiLogin(email, password = DEMO_PASSWORD) {
  const res = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`apiLogin(${email}) failed: ${res.status} ${body.message}`);
  return body.data;
}

/** Put a session straight into localStorage (used where login itself isn't under test). */
export async function sessionAs(page, email, password = DEMO_PASSWORD) {
  const { token, user } = await apiLogin(email, password);
  await page.goto("/about");
  await page.evaluate(
    ([t, u]) => {
      localStorage.setItem("token", t);
      localStorage.setItem("user", JSON.stringify(u));
    },
    [token, user]
  );
  return { token, user };
}

/** Log in through the real form. */
export async function loginViaForm(page, email, password = DEMO_PASSWORD) {
  if (!/\/login/.test(page.url())) await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole("button", { name: "Log in", exact: true }).click();
}

/** Register a fresh account through the UI. role: "student" | "user". */
export async function registerViaUI(page, role = "student", tag = role) {
  const email = e2eEmail(tag);
  const password = "E2e@12345";
  const name = `E2E ${role === "student" ? "Student" : "User"} ${uniq().slice(-6)}`;
  await page.goto("/register");
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByLabel("Confirm password").fill(password);
  await page.getByText(role === "student" ? "Student" : "General user", { exact: true }).click();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(new RegExp(`/${role}/dashboard$`));
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  return { email, password, name };
}

export const sidebar = (page) => page.getByRole("navigation", { name: "Primary" });
export const mainHeading = (page) => page.locator("main").getByRole("heading", { level: 1 });
export const toast = (page, text) => page.locator('[role="status"]').filter({ hasText: text }).first();

/** Wait until all react-hot-toast notifications have left the screen (they overlay the top-right header). */
export async function waitToastsGone(page) {
  await expect(page.locator("[data-rht-toaster] [role='status']")).toHaveCount(0, { timeout: 10_000 });
}

/** Asserts that the main area shows no ErrorState / NotFound. */
export async function expectNoErrorState(page) {
  await expect(page.getByText("We couldn't load this")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Page not found" })).toHaveCount(0);
}

/** Wait until loaders/skeletons are gone. */
export async function waitForIdle(page) {
  await page.waitForLoadState("networkidle").catch(() => {});
  await expect(page.locator('[role="status"][aria-label^="Loading"]')).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator("main [role=\"status\"]").filter({ hasText: /^Loading/ })).toHaveCount(0, { timeout: 15_000 });
}

/**
 * Extended test with an automatic `monitor` fixture: records console errors, page errors,
 * API responses >= 400 and failed requests. Every observation is appended to
 * e2e-results/observed-issues.jsonl for the report. Use monitor.allow(re) for expected ones and
 * monitor.expectClean() to assert none occurred.
 */
export const test = base.extend({
  monitor: [
    async ({ page }, use, testInfo) => {
      const issues = [];
      const allowed = [];
      const isAllowed = (s) => allowed.some((re) => re.test(s));
      page.on("console", (msg) => {
        if (msg.type() === "error") issues.push({ kind: "console", text: msg.text().slice(0, 500), url: page.url() });
      });
      page.on("pageerror", (err) => issues.push({ kind: "pageerror", text: String(err?.message || err).slice(0, 500), url: page.url() }));
      page.on("response", (res) => {
        const u = res.url();
        if (res.status() >= 400 && (u.includes("/api/") || u.startsWith("http://localhost:5173")))
          issues.push({ kind: "http", text: `${res.request().method()} ${u} -> ${res.status()}`, status: res.status(), url: page.url() });
      });
      page.on("requestfailed", (req) => {
        const f = req.failure()?.errorText || "";
        // aborted navigations/HMR are noise
        if (/ERR_ABORTED/.test(f)) return;
        issues.push({ kind: "requestfailed", text: `${req.method()} ${req.url()} ${f}`, url: page.url() });
      });
      const api = {
        issues,
        allow: (re) => allowed.push(re),
        unexpected: () => issues.filter((i) => !isAllowed(i.text)),
        expectClean: (label = "") => {
          const bad = issues.filter((i) => !isAllowed(i.text));
          expect(bad, `Unexpected console/page/network errors ${label}:\n${bad.map((b) => `[${b.kind}] ${b.text} @ ${b.url}`).join("\n")}`).toEqual([]);
        },
      };
      await use(api);
      if (issues.length) {
        fs.mkdirSync(RESULTS_DIR, { recursive: true });
        const lines = issues.map((i) => JSON.stringify({ project: testInfo.project.name, test: testInfo.title, allowed: isAllowed(i.text), ...i }));
        fs.appendFileSync(ISSUES_FILE, lines.join("\n") + "\n");
      }
    },
    { auto: true },
  ],
});

export { expect };
