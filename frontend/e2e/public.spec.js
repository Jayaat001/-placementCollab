import { expect, shot, test } from "./helpers.js";

test.describe("Public pages [AC1]", () => {
  test("[AC1] Home renders hero, CTA, feature cards and footer", async ({ page, monitor }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: /placement preparation, organised/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Get started free/i })).toBeVisible();
    // stats strip with real seed counts
    for (const s of ["DSA topics", "Interview tracks", "Learning paths", "Practice tests", "Sample drives"]) {
      await expect(page.getByLabel("Platform at a glance").getByText(s, { exact: true })).toBeVisible();
    }
    for (const f of ["DSA preparation", "Interview preparation", "Practice tests", "Jobs & drives", "Application tracker", "Resume builder", "Placement preparation", "Learning hub", "Progress analytics"]) {
      await expect(page.getByRole("heading", { name: f, exact: true })).toBeVisible();
    }
    for (const r of ["Students", "General users", "Admins"]) await expect(page.getByRole("heading", { name: r, exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: /four clear steps/i })).toBeVisible();
    const footer = page.getByRole("navigation", { name: "Footer" });
    await expect(footer.getByRole("link")).toHaveText(["Features", "How it works", "Who it's for", "Home", "About", "Login", "Register", "Reset password"]);
    await shot(page, "public-home");
    await page.getByRole("link", { name: /Get started free/i }).click();
    await expect(page).toHaveURL(/\/register$/);
    monitor.expectClean();
  });

  test("[AC1] About renders purpose and modules", async ({ page, monitor }) => {
    await page.goto("/about");
    await expect(page.getByRole("heading", { level: 1, name: /single workspace for career preparation/i })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Public" }).getByRole("link", { name: "About" })).toHaveAttribute("aria-current", "page");
    await shot(page, "public-about");
    monitor.expectClean();
  });

  test("[AC1] Login page renders form and demo account buttons", async ({ page, monitor }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { level: 1, name: "Welcome back" })).toBeVisible();
    // split-screen: brand panel with value props on desktop
    await expect(page.getByRole("complementary", { name: "About CareerPath" })).toBeVisible();
    await expect(page.getByLabel("Email")).toBeVisible();
    await expect(page.getByLabel(/^Password/)).toBeVisible();
    for (const r of ["Student", "General user", "Admin"]) await expect(page.getByRole("button", { name: `Use ${r}` })).toBeVisible();
    // client-side validation
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page.getByText("Email is required")).toBeVisible();
    await expect(page.getByText("Password is required")).toBeVisible();
    // demo button fills the form
    await page.getByRole("button", { name: "Use Admin" }).click();
    await expect(page.getByLabel("Email")).toHaveValue("admin@demo.dev");
    await expect(page.getByLabel(/^Password/)).toHaveValue("Demo@123");
    // show/hide password
    await page.getByRole("button", { name: "Show password" }).click();
    await expect(page.getByLabel(/^Password/)).toHaveAttribute("type", "text");
    await shot(page, "public-login");
    monitor.expectClean();
  });

  test("[AC1] Register page renders form with account types and validates", async ({ page, monitor }) => {
    await page.goto("/register");
    await expect(page.getByRole("heading", { level: 1, name: "Create your account" })).toBeVisible();
    await expect(page.getByRole("group", { name: "Account type" })).toBeVisible();
    await page.getByLabel("Full name").fill("x");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByLabel(/^Password/).fill("123");
    await page.getByLabel("Confirm password").fill("456");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Enter a valid email address")).toBeVisible();
    await expect(page.getByText("Password must be at least 6 characters")).toBeVisible();
    await expect(page.getByText("Passwords do not match")).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
    await shot(page, "public-register");
    monitor.expectClean();
  });

  test("[AC1] Forgot password shows demo confirmation without claiming a real email", async ({ page, monitor }) => {
    await page.goto("/forgot-password");
    await expect(page.getByRole("heading", { level: 1, name: "Reset your password" })).toBeVisible();
    await page.getByRole("button", { name: "Request reset" }).click();
    await expect(page.getByText("Email is required")).toBeVisible();
    await page.getByLabel("Email").fill("someone@example.com");
    await page.getByRole("button", { name: "Request reset" }).click();
    const status = page.getByRole("status").filter({ hasText: /reset instructions/i });
    await expect(status).toBeVisible();
    await expect(status).toContainText(/no email is sent/i);
    await expect(page.locator("main")).not.toContainText(/(we've sent|we have sent|email has been sent|check your inbox)/i);
    await shot(page, "public-forgot-password");
    monitor.expectClean();
  });

  test("[AC1] Unknown URL shows the NotFound page", async ({ page, monitor }) => {
    await page.goto("/this/page/does-not-exist");
    await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Go to home" })).toBeVisible();
    await shot(page, "public-notfound");
    await page.getByRole("link", { name: "Go to home" }).click();
    await expect(page).toHaveURL("http://localhost:5173/");
    monitor.expectClean();
  });
});
