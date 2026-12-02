import { DEMO, SIDEBAR, SIDEBAR_GROUPS, expect, sidebarText, loginViaForm, mainHeading, registerViaUI, shot, sidebar, test, toast, waitToastsGone } from "./helpers.js";

test.describe("Authentication & role routing [AC2][AC3]", () => {
  for (const role of ["student", "user", "admin"]) {
    test(`[AC2][AC3] ${role} logs in via the form and gets its own dashboard + exact sidebar`, async ({ page, monitor }) => {
      await loginViaForm(page, DEMO[role].email);
      await expect(page).toHaveURL(new RegExp(`/${role}/dashboard$`));
      await expect(mainHeading(page)).toBeVisible();
      // grouped sidebar: exact links in order (a link may carry a live count badge) + group labels
      await expect(sidebar(page).getByRole("link")).toHaveText(sidebarText(role));
      for (const g of SIDEBAR_GROUPS[role]) await expect(sidebar(page).getByText(g, { exact: true })).toBeVisible();
      for (const [label, to] of SIDEBAR[role]) {
        await expect(sidebar(page).getByRole("link", { name: label, exact: true })).toHaveAttribute("href", to);
      }
      // active route highlighted
      await expect(sidebar(page).getByRole("link", { name: SIDEBAR[role][0][0], exact: true })).toHaveAttribute("aria-current", "page");
      monitor.expectClean();
    });
  }

  test("[AC2] demo-account button + submit logs in as student", async ({ page, monitor }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Use Student" }).click();
    await page.getByRole("button", { name: "Log in", exact: true }).click();
    await expect(page).toHaveURL(/\/student\/dashboard$/);
    monitor.expectClean();
  });

  test("[AC2] wrong password shows an error and stays on /login", async ({ page, monitor }) => {
    monitor.allow(/auth\/login -> 401|status of 401/);
    await loginViaForm(page, DEMO.student.email, "WrongPassword!1");
    await expect(page.getByRole("alert")).toContainText("Invalid email or password");
    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => localStorage.getItem("token"))).toBeNull();
    monitor.expectClean();
  });

  test("[AC2][AC3] register a new student → student dashboard", async ({ page, monitor }) => {
    const acct = await registerViaUI(page, "student", "reg-student");
    await expect(mainHeading(page)).toContainText(`Welcome back, ${acct.name.split(" ")[0]}`);
    await expect(sidebar(page).getByRole("link")).toHaveText(sidebarText("student"));
    monitor.expectClean();
  });

  test("[AC2][AC3] register a new general user → user dashboard", async ({ page, monitor }) => {
    await registerViaUI(page, "user", "reg-user");
    await expect(sidebar(page).getByRole("link")).toHaveText(sidebarText("user"));
    monitor.expectClean();
  });

  test("[AC2] registering a duplicate email shows an error", async ({ page, monitor }) => {
    monitor.allow(/auth\/register -> 409|status of 409/);
    await page.goto("/register");
    await page.getByLabel("Full name").fill("E2E Dup");
    await page.getByLabel("Email").fill(DEMO.student.email);
    await page.getByLabel(/^Password/).fill("E2e@12345");
    await page.getByLabel("Confirm password").fill("E2e@12345");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/\/register$/);
    monitor.expectClean();
  });

  test("[AC2] logout clears the session", async ({ page, monitor }) => {
    await loginViaForm(page, DEMO.student.email);
    await expect(page).toHaveURL(/\/student\/dashboard$/);
    await waitToastsGone(page); // the "Welcome back" toast overlays the account menu (see separate defect test)
    await page.getByRole("button", { name: /Account menu for/ }).click();
    await expect(page.getByRole("menu")).toContainText(DEMO.student.email);
    await page.getByRole("menuitem", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/login$/);
    expect(await page.evaluate(() => [localStorage.getItem("token"), localStorage.getItem("user")])).toEqual([null, null]);
    await page.goto("/student/dashboard");
    await expect(page).toHaveURL(/\/login$/);
    monitor.expectClean();
  });

  test("[AC17] account menu is clickable right after login (not covered by the welcome toast)", async ({ page, monitor }) => {
    await loginViaForm(page, DEMO.student.email);
    await expect(page).toHaveURL(/\/student\/dashboard$/);
    await expect(toast(page, "Welcome back")).toBeVisible();
    // A user who immediately opens the account menu (to log out / open settings) must be able to.
    await page.getByRole("button", { name: /Account menu for/ }).click({ timeout: 2500 });
    await expect(page.getByRole("menu")).toBeVisible();
    monitor.expectClean();
  });

  test("[AC3] unauthenticated visit to a protected URL → /login, then returns there after login", async ({ page, monitor }) => {
    await page.goto("/student/progress");
    await expect(page).toHaveURL(/\/login$/);
    await loginViaForm(page, DEMO.student.email);
    await expect(page).toHaveURL(/\/student\/progress$/);
    await expect(mainHeading(page)).toHaveText("Progress analytics");
    monitor.expectClean();
  });

  test("[AC3] student visiting /admin/... is bounced to own dashboard", async ({ page, monitor }) => {
    await loginViaForm(page, DEMO.student.email);
    await expect(page).toHaveURL(/\/student\/dashboard$/);
    await page.goto("/admin/users");
    await expect(page).toHaveURL(/\/student\/dashboard$/);
    await page.goto("/user/resources");
    await expect(page).toHaveURL(/\/student\/dashboard$/);
    monitor.expectClean();
  });

  test("[AC3][PRD 6.9] general user cannot reach student-only modules or admin tools", async ({ page, monitor }) => {
    await loginViaForm(page, DEMO.user.email);
    await expect(page).toHaveURL(/\/user\/dashboard$/);
    const nav = sidebar(page);
    for (const forbidden of ["DSA Practice", "Aptitude Practice", "Interview Prep", "Resume Builder", "Placement Prep", "My Applications", "My Progress", "Users", "Analytics"]) {
      await expect(nav.getByRole("link", { name: forbidden })).toHaveCount(0);
    }
    // no student analytics charts on the user dashboard
    await expect(page.locator(".recharts-surface")).toHaveCount(0);
    for (const url of ["/student/dsa", "/student/progress", "/student/applications", "/student/practice", "/admin/users", "/admin/analytics", "/admin/jobs"]) {
      await page.goto(url);
      await expect(page, `visiting ${url}`).toHaveURL(/\/user\/dashboard$/);
    }
    await shot(page, "user-forbidden-redirect");
    monitor.expectClean();
  });

  test("[AC3] logged-in user visiting /login is sent to their dashboard", async ({ page, monitor }) => {
    await loginViaForm(page, DEMO.admin.email);
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await page.goto("/login");
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    monitor.expectClean();
  });
});
