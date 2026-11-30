import { expect, mainHeading, registerViaUI, shot, test, toast, waitForIdle } from "./helpers.js";

const PATHS = ["C", "C++", "Java", "Python", "JavaScript", "React.js", "SQL"];

for (const role of ["student", "user"]) {
  test.describe(`Learning Hub (${role}) [AC9][AC14]`, () => {
    test(`[AC9][AC14] ${role}: open a path, mark a topic complete, progress updates and persists`, async ({ page, monitor }) => {
      await registerViaUI(page, role, `learn-${role}`);
      await page.goto(`/${role}/learning`);
      await waitForIdle(page);
      await expect(mainHeading(page)).toHaveText("Programming learning paths");
      await expect(page.getByRole("link", { name: /^Open path: / })).toHaveCount(7);
      for (const p of PATHS) await expect(page.getByRole("link", { name: `Open path: ${p}`, exact: true })).toBeVisible();

      await page.getByRole("link", { name: "Open path: Python", exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`/${role}/learning/python$`));
      await expect(mainHeading(page)).toHaveText("Python");
      await expect(page.getByRole("heading", { name: "Learning roadmap" })).toBeVisible();
      const progress = page.getByRole("progressbar", { name: /topics completed$/ });
      await expect(progress).toHaveAttribute("aria-label", /^0 of \d+ topics completed$/);
      const n = Number((await progress.getAttribute("aria-label")).match(/of (\d+)/)[1]);
      expect(n).toBeGreaterThanOrEqual(4);

      // first topic is expanded by default; mark it complete
      const firstTopic = page.locator("section[aria-labelledby='topics-heading'] > ol > li").first();
      const topicTitle = (await firstTopic.locator("h3 button span").first().innerText()).trim();
      await firstTopic.getByRole("button", { name: "Mark complete" }).click();
      await expect(toast(page, "Topic completed")).toBeVisible();
      await expect(firstTopic.getByRole("button", { name: /Completed — mark as not done/ })).toHaveAttribute("aria-pressed", "true");
      await expect(progress).toHaveAttribute("aria-label", `1 of ${n} topics completed`);

      // expand a second topic and complete it too
      const second = page.locator("section[aria-labelledby='topics-heading'] > ol > li").nth(1);
      await second.locator("h3 button").click();
      await expect(second.locator("h3 button")).toHaveAttribute("aria-expanded", "true");
      await second.getByRole("button", { name: "Mark complete" }).click();
      await expect(progress).toHaveAttribute("aria-label", `2 of ${n} topics completed`);
      // un-complete it again
      await second.getByRole("button", { name: /Completed — mark as not done/ }).click();
      await expect(progress).toHaveAttribute("aria-label", `1 of ${n} topics completed`);
      await shot(page, `${role}-learning-path`);

      // persists after reload
      await page.reload();
      await waitForIdle(page);
      await expect(page.getByRole("progressbar", { name: /topics completed$/ })).toHaveAttribute("aria-label", `1 of ${n} topics completed`);
      await expect(page.getByRole("button", { name: `${topicTitle} (completed)` })).toBeVisible();

      // hub card reflects it
      await page.getByRole("link", { name: "All learning paths" }).click();
      await expect(page.getByRole("progressbar", { name: `1 of ${n} topics completed` })).toBeVisible();
      monitor.expectClean();
    });
  });
}
