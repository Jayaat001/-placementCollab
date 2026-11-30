import { DEMO, expect, sessionAs, shot, test, waitForIdle } from "./helpers.js";

/** A ChartCard is a <section aria-label=title>; assert it rendered a recharts SVG with marks, not its empty state. */
async function expectChart(page, title, markSelector = ".recharts-bar-rectangle, .recharts-line-curve, .recharts-sector, .recharts-area-area") {
  const card = page.getByRole("region", { name: title, exact: true });
  await expect(card, `chart card "${title}"`).toBeVisible();
  await expect(card.getByText(/No data to show yet|No activity this week yet|aren't tracking any/)).toHaveCount(0);
  await expect(card.locator("svg.recharts-surface").first(), `svg in "${title}"`).toBeVisible();
  await expect.poll(() => card.locator(markSelector).count(), { message: `data marks in "${title}"` }).toBeGreaterThan(0);
  // accessible table alternative
  const toggle = card.getByRole("button", { name: "View table" });
  if (await toggle.count()) {
    await toggle.click();
    await expect(card.locator("table tbody tr").first()).toBeVisible();
    await card.getByRole("button", { name: "Hide table" }).click();
  }
}

test.describe("Charts render with data [AC13]", () => {
  test("[AC13] student dashboard + My Progress charts", async ({ page, monitor }) => {
    await sessionAs(page, DEMO.student.email);
    await page.goto("/student/dashboard");
    await waitForIdle(page);
    await expectChart(page, "Weekly learning activity");
    await expect(page.getByRole("progressbar", { name: "Placement readiness" })).not.toHaveAttribute("aria-valuenow", "0");
    await shot(page, "charts-student-dashboard");

    await page.goto("/student/progress");
    await waitForIdle(page);
    for (const t of ["DSA completion by topic", "Weekly learning activity", "Interview completion by category", "Placement tracker by status"]) await expectChart(page, t);
    const diff = page.getByRole("region", { name: "DSA by difficulty", exact: true });
    await expect(diff.getByRole("progressbar")).toHaveCount(3);
    await shot(page, "charts-student-progress");
    monitor.expectClean();
  });

  test("[AC13] general user dashboard shows calculated data panels (no charts by design, PRD 6.9)", async ({ page, monitor }) => {
    await sessionAs(page, DEMO.user.email);
    await page.goto("/user/dashboard");
    await waitForIdle(page);
    const featured = page.getByRole("region", { name: "Featured career resources" });
    await expect(featured.getByText("No featured resources yet")).toHaveCount(0);
    await expect(featured.getByText("Sample data").first()).toBeVisible();
    const rec = page.getByRole("region", { name: "Recommended learning paths" });
    await expect(rec.getByText("No recommendations yet")).toHaveCount(0);
    await expect(page.getByRole("progressbar", { name: "Learning progress" })).toBeVisible();
    await shot(page, "charts-user-dashboard");
    monitor.expectClean();
  });

  test("[AC13] admin overview + analytics charts", async ({ page, monitor }) => {
    await sessionAs(page, DEMO.admin.email);
    await page.goto("/admin/dashboard");
    await waitForIdle(page);
    await expectChart(page, "Users by role");
    await expectChart(page, "Content library");
    await shot(page, "charts-admin-overview");
    await page.goto("/admin/analytics");
    await waitForIdle(page);
    for (const t of ["Monthly user growth", "Module engagement", "Daily platform activity", "Resume activity"]) await expectChart(page, t);
    await shot(page, "charts-admin-analytics");
    monitor.expectClean();
  });
});
