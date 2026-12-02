// Runs only on the "tablet" (768x1024) and "mobile" (390x844) projects.
import { DEMO, expect, loginViaForm, mainHeading, shot, test, waitForIdle, waitToastsGone } from "./helpers.js";

async function expectNoHorizontalOverflow(page, where) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), { message: `horizontal overflow on ${where}` })
    .toBeLessThanOrEqual(1);
}

const drawer = (page) => page.getByRole("dialog", { name: "Navigation menu" });

async function navigateViaDrawer(page, label, url) {
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await expect(drawer(page)).toBeVisible();
  await drawer(page).getByRole("link", { name: label, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${url}$`));
  await expect(drawer(page)).toBeHidden();
  await waitForIdle(page);
  await expect(mainHeading(page)).toBeVisible();
}

test.describe("Responsive layout [AC15][AC5]", () => {
  test("[AC15] public pages fit the viewport", async ({ page, monitor }, info) => {
    // auth screens use a full-screen split layout; finish on "/" so the public mobile menu is present below
    for (const [url, name] of [["/login", "login"], ["/register", "register"], ["/forgot-password", "forgot-password"], ["/about", "about"], ["/", "home"]]) {
      await page.goto(url);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expectNoHorizontalOverflow(page, url);
      await shot(page, `${info.project.name}-public-${name}`);
    }
    if ((page.viewportSize()?.width || 0) < 768) {
      await page.getByRole("button", { name: "Open menu" }).click();
      await page.getByRole("navigation", { name: "Public mobile" }).getByRole("link", { name: "About" }).click();
      await expect(page).toHaveURL(/\/about$/);
    }
    monitor.expectClean();
  });

  test("[AC15][AC5] student: login, dashboard, drawer open/close (button, overlay, Escape), drawer navigation", async ({ page, monitor }, info) => {
    const p = info.project.name;
    await loginViaForm(page, DEMO.student.email);
    await expect(page).toHaveURL(/\/student\/dashboard$/);
    await waitForIdle(page);
    await expect(page.getByRole("complementary", { name: "Sidebar" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Open navigation menu" })).toBeVisible();
    await expectNoHorizontalOverflow(page, "student dashboard");
    await waitToastsGone(page);
    await shot(page, `${p}-student-dashboard`);

    const vw = page.viewportSize().width;
    const open = page.getByRole("button", { name: "Open navigation menu" });
    // close button
    await open.click();
    await expect(drawer(page)).toBeVisible();
    await expect(open).toHaveAttribute("aria-expanded", "true");
    const box = await drawer(page).boundingBox();
    expect(box.x).toBeLessThanOrEqual(1); // slides in from the left
    await expect(drawer(page).getByRole("link")).toHaveCount(12);
    await shot(page, `${p}-student-drawer-open`);
    await drawer(page).getByRole("button", { name: "Close navigation menu" }).click();
    await expect(drawer(page)).toBeHidden();
    // overlay
    await open.click();
    await expect(drawer(page)).toBeVisible();
    await page.getByTestId("drawer-overlay").click({ position: { x: vw - 15, y: 300 } });
    await expect(drawer(page)).toBeHidden();
    // Escape
    await open.click();
    await expect(drawer(page)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer(page)).toBeHidden();
    await expect(open).toBeFocused();

    for (const [label, url, name] of [
      ["DSA Practice", "/student/dsa", "dsa"],
      ["Aptitude Practice", "/student/practice", "practice"],
      ["Interview Prep", "/student/interview", "interview"],
      ["Jobs & Drives", "/student/jobs", "jobs"],
      ["My Applications", "/student/applications", "applications"],
      ["Learning Hub", "/student/learning", "learning"],
      ["My Progress", "/student/progress", "progress"],
    ]) {
      await navigateViaDrawer(page, label, url);
      await expectNoHorizontalOverflow(page, url);
      await shot(page, `${p}-student-${name}`);
    }
    monitor.expectClean();
  });

  test("[AC15] student: resume builder is usable", async ({ page, monitor }, info) => {
    await loginViaForm(page, DEMO.student.email);
    await expect(page).toHaveURL(/\/student\/dashboard$/);
    await navigateViaDrawer(page, "Resume Builder", "/student/resume");
    await page.getByRole("button", { name: "New", exact: true }).click(); // local-only blank form; nothing is saved to the account
    await page.getByRole("textbox", { name: /Full name/ }).fill("Mobile Tester");
    await page.getByRole("textbox", { name: /^Email/ }).fill("mobile@example.com");
    await page.getByRole("button", { name: "Add education" }).click();
    await page.locator("fieldset").first().getByRole("textbox", { name: "Institution" }).fill("Responsive University");
    const preview = page.getByRole("article", { name: "Resume preview" });
    await preview.scrollIntoViewIfNeeded();
    await expect(preview.getByRole("heading", { level: 2 })).toHaveText("Mobile Tester");
    await expect(preview).toContainText("Responsive University");
    await expect(page.getByRole("button", { name: /Save resume|Update resume/ })).toBeVisible();
    await expectNoHorizontalOverflow(page, "/student/resume");
    await shot(page, `${info.project.name}-student-resume`);
    monitor.expectClean();
  });

  test("[AC15] general user and admin key pages fit the viewport", async ({ page, monitor }, info) => {
    const p = info.project.name;
    await loginViaForm(page, DEMO.user.email);
    await expect(page).toHaveURL(/\/user\/dashboard$/);
    await waitForIdle(page);
    await expectNoHorizontalOverflow(page, "user dashboard");
    await waitToastsGone(page);
    await shot(page, `${p}-user-dashboard`);
    await navigateViaDrawer(page, "Jobs & Drives", "/user/jobs");
    await expectNoHorizontalOverflow(page, "/user/jobs");
    await shot(page, `${p}-user-jobs`);
    await navigateViaDrawer(page, "Career Resources", "/user/resources");
    await expectNoHorizontalOverflow(page, "/user/resources");
    await shot(page, `${p}-user-resources`);
    await waitToastsGone(page);
    await page.getByRole("button", { name: /Account menu for/ }).click();
    await page.getByRole("menuitem", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/login$/);

    await loginViaForm(page, DEMO.admin.email);
    await expect(page).toHaveURL(/\/admin\/dashboard$/);
    await waitForIdle(page);
    await expectNoHorizontalOverflow(page, "admin dashboard");
    await waitToastsGone(page);
    await shot(page, `${p}-admin-dashboard`);
    await navigateViaDrawer(page, "Users", "/admin/users");
    await expectNoHorizontalOverflow(page, "/admin/users");
    await shot(page, `${p}-admin-users`);
    await navigateViaDrawer(page, "Analytics", "/admin/analytics");
    await expectNoHorizontalOverflow(page, "/admin/analytics");
    await shot(page, `${p}-admin-analytics`);
    monitor.expectClean();
  });
});
