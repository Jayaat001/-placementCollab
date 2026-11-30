import { expect, mainHeading, registerViaUI, shot, test, toast, waitForIdle } from "./helpers.js";

test.describe("Placement preparation [AC11][AC14]", () => {
  test("[AC11][AC14] add resource to tracker, Saved→Applied→Interview, persists; sample-data label shown", async ({ page, monitor }) => {
    await registerViaUI(page, "student", "place");
    await page.goto("/student/placement");
    await waitForIdle(page);
    await expect(mainHeading(page)).toHaveText("Placement preparation");
    await expect(page.getByText(/marked “Sample data” are illustrative examples/)).toBeVisible();
    await expect(page.getByText(/Nothing here submits an application to a real employer/)).toBeVisible();
    await expect(page.getByText("Sample data", { exact: true }).first()).toBeVisible();

    // category tabs
    await page.getByRole("tab", { name: "Company-wise Preparation" }).click();
    await expect(page.getByRole("tab", { name: "Company-wise Preparation" })).toHaveAttribute("aria-selected", "true");
    // wait until the grid shows only company-wise cards (the previous category's list is replaced asynchronously)
    await waitForIdle(page);
    await expect.poll(async () => {
      const cats = await page.locator("article .badge.bg-slate-100").allInnerTexts();
      return cats.length > 0 && cats.every((c) => c.trim() === "Company-wise Preparation");
    }).toBe(true);
    const firstCard = page.locator("article").filter({ has: page.getByRole("button", { name: "Add to tracker" }) }).first();
    const company = (await firstCard.getByRole("heading", { level: 3 }).innerText()).trim();
    const card = page.locator("article").filter({ has: page.getByRole("heading", { level: 3, name: company, exact: true }) });
    await card.getByRole("button", { name: "View details" }).click();
    await expect(card.getByRole("button", { name: "Show less" })).toHaveAttribute("aria-expanded", "true");

    await card.getByRole("button", { name: "Add to tracker" }).click();
    await expect(toast(page, `${company} added to your tracker`)).toBeVisible();
    await expect(card.getByRole("button", { name: "In tracker" })).toBeDisabled();

    await page.getByRole("tab", { name: /Application tracker/ }).click();
    await expect(page.getByRole("tab", { name: /Application tracker/ })).toContainText("(1)");
    const tracked = page.locator('ul[aria-label="Tracked applications"] > li').filter({ hasText: company });
    await expect(tracked).toBeVisible();
    await expect(tracked.getByText("Sample data", { exact: true })).toBeVisible();
    const status = page.getByLabel(`Status for ${company}`, { exact: true });
    await expect(status).toHaveValue("Saved");

    for (const s of ["Applied", "Interview"]) {
      await status.selectOption(s);
      await expect(toast(page, `Status changed to ${s}`)).toBeVisible();
      await expect(status).toHaveValue(s);
    }
    const counts = page.getByRole("list", { name: "Applications by status" });
    await expect(counts.locator("li").filter({ hasText: "Interview" })).toContainText("1");
    await expect(counts.locator("li").filter({ hasText: "Saved" })).toContainText("0");

    // notes
    await tracked.getByRole("textbox").fill("E2E round 1 on Monday");
    await tracked.getByRole("button", { name: "Save notes" }).click();
    await expect(toast(page, "Notes saved")).toBeVisible();
    await shot(page, "student-placement-tracker");

    // persists after reload
    await page.reload();
    await waitForIdle(page);
    await page.getByRole("tab", { name: /Application tracker/ }).click();
    await expect(page.getByLabel(`Status for ${company}`, { exact: true })).toHaveValue("Interview");
    await expect(page.locator('ul[aria-label="Tracked applications"] > li').filter({ hasText: company }).getByRole("textbox")).toHaveValue("E2E round 1 on Monday");

    // dashboard / progress reflect the tracker
    await page.goto("/student/progress");
    await expect(page.getByRole("region", { name: "Placement tracker by status" }).locator(".recharts-surface").first()).toBeVisible();
    monitor.expectClean();
  });
});
