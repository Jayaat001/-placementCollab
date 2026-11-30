import { DEMO, SIDEBAR, expect, sessionAs, shot, sidebar, test } from "./helpers.js";

test.describe("Layout: left sidebar & collapse [AC4][AC5]", () => {
  for (const role of ["student", "user", "admin"]) {
    test(`[AC4] ${role}: primary nav is a left sidebar, content to its right, no nav in the top bar`, async ({ page, monitor }) => {
      await sessionAs(page, DEMO[role].email);
      await page.goto(SIDEBAR[role][0][1]);
      const aside = page.getByRole("complementary", { name: "Sidebar" });
      await expect(aside).toBeVisible();
      const sb = await aside.boundingBox();
      const main = await page.locator("main#main-content").boundingBox();
      expect(sb.x).toBeLessThanOrEqual(2);
      expect(sb.height).toBeGreaterThanOrEqual(850); // full viewport height (900)
      expect(sb.width).toBeLessThan(400);
      expect(main.x).toBeGreaterThanOrEqual(sb.x + sb.width - 1);
      // primary nav lives inside the sidebar
      const nav = sidebar(page);
      const nb = await nav.boundingBox();
      expect(nb.x).toBeGreaterThanOrEqual(sb.x);
      expect(nb.x + nb.width).toBeLessThanOrEqual(sb.x + sb.width + 1);
      // top bar contains no navigation / module links
      const header = page.locator("header").first();
      await expect(header.getByRole("navigation")).toHaveCount(0);
      await expect(header.getByRole("link")).toHaveCount(0);
      for (const [label] of SIDEBAR[role]) await expect(header.getByRole("link", { name: label })).toHaveCount(0);
      monitor.expectClean();
    });
  }

  test("[AC5] desktop sidebar collapses and expands, and the state persists after reload", async ({ page, monitor }) => {
    await sessionAs(page, DEMO.student.email);
    await page.goto("/student/dashboard");
    const aside = page.getByRole("complementary", { name: "Sidebar" });
    const wide = (await aside.boundingBox()).width;
    expect(wide).toBeGreaterThan(200);
    await page.getByRole("button", { name: "Collapse sidebar" }).click();
    await expect(page.getByRole("button", { name: "Expand sidebar" })).toHaveAttribute("aria-expanded", "false");
    await expect.poll(async () => (await aside.boundingBox()).width).toBeLessThan(100);
    // labels visually hidden but links remain accessible
    await expect(sidebar(page).getByRole("link", { name: "DSA Preparation" })).toBeVisible();
    await expect(sidebar(page).getByText("DSA Preparation")).toHaveClass(/sr-only/);
    const mainX = (await page.locator("main#main-content").boundingBox()).x;
    expect(mainX).toBeGreaterThanOrEqual(70);
    await shot(page, "student-sidebar-collapsed");
    // navigate while collapsed
    await sidebar(page).getByRole("link", { name: "DSA Preparation" }).click();
    await expect(page).toHaveURL(/\/student\/dsa$/);
    // persists after reload
    await page.reload();
    await expect(page.getByRole("button", { name: "Expand sidebar" })).toBeVisible();
    await expect.poll(async () => (await aside.boundingBox()).width).toBeLessThan(100);
    await page.getByRole("button", { name: "Expand sidebar" }).click();
    await expect(page.getByRole("button", { name: "Collapse sidebar" })).toHaveAttribute("aria-expanded", "true");
    await expect.poll(async () => (await aside.boundingBox()).width).toBeGreaterThan(200);
    await page.reload();
    await expect(page.getByRole("button", { name: "Collapse sidebar" })).toBeVisible();
    monitor.expectClean();
  });
});
