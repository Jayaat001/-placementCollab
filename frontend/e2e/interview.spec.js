import { expect, mainHeading, registerViaUI, shot, test, toast, waitForIdle } from "./helpers.js";

const items = (page) => page.locator('ul[aria-label="Interview questions"] > li');
const titleOf = (li) => li.locator("h3 button");

test.describe("Interview preparation [AC8][AC14]", () => {
  test("[AC8][AC14] category filter, search, difficulty, expand, bookmark, complete, persistence", async ({ page, monitor }) => {
    test.setTimeout(120_000);
    await registerViaUI(page, "student", "intv");
    await page.goto("/student/interview");
    await waitForIdle(page);
    await expect(mainHeading(page)).toHaveText("Interview questions");
    await expect(items(page).first()).toBeVisible();
    const overall = page.getByRole("progressbar", { name: /^Overall: / });
    await expect(overall).toHaveAttribute("aria-label", /^Overall: 0 of \d+$/);
    const total = Number((await overall.getAttribute("aria-label")).match(/of (\d+)/)[1]);

    // category filter via dropdown
    await page.getByLabel("Category", { exact: true }).selectOption({ label: "JavaScript" });
    await expect.poll(async () => {
      const subs = await items(page).locator("article .text-xs.font-medium").allInnerTexts();
      return subs.length > 0 && subs.every((s) => s.trim() === "JavaScript");
    }).toBe(true);
    // category filter via the progress sidebar button (toggle)
    await page.getByLabel("Category", { exact: true }).selectOption("");
    await page.getByRole("button", { name: /^HTML/ }).click();
    await expect(page.getByRole("button", { name: /^HTML/ })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByLabel("Category", { exact: true })).toHaveValue(/.+/);
    await expect.poll(async () => {
      const subs = await items(page).locator("article .text-xs.font-medium").allInnerTexts();
      return subs.length > 0 && subs.every((s) => s.trim() === "HTML");
    }).toBe(true);
    const htmlCount = await items(page).count();

    const first = items(page).first();
    const q = (await titleOf(first).innerText()).trim();
    const diff = (await first.locator("article .badge").first().innerText()).trim();

    // search
    const term = q.split(/\s+/).slice(0, 4).join(" ").replace(/[?.,]$/, "");
    await page.getByRole("searchbox", { name: "Search interview questions" }).fill(term);
    await expect.poll(async () => {
      const t = await items(page).allInnerTexts();
      return t.length >= 1 && t.every((x) => x.toLowerCase().includes(term.toLowerCase()));
    }).toBe(true);
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect.poll(() => items(page).count()).toBe(htmlCount);

    // difficulty
    await page.getByLabel("Difficulty", { exact: true }).selectOption(diff);
    await expect.poll(async () => {
      const ds = await items(page).locator("article .badge:first-child").allInnerTexts();
      return ds.length > 0 && ds.every((d) => d.trim() === diff);
    }).toBe(true);
    await page.getByLabel("Difficulty", { exact: true }).selectOption("");

    // expand Q&A
    const card = items(page).filter({ hasText: q }).first();
    await titleOf(card).click();
    await expect(titleOf(card)).toHaveAttribute("aria-expanded", "true");
    await expect(card.getByText("Answer", { exact: true })).toBeVisible();

    // bookmark
    await card.getByRole("button", { name: `Bookmark: ${q}`, exact: true }).click();
    await expect(card.getByRole("button", { name: `Remove bookmark: ${q}`, exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(toast(page, "Bookmarked")).toBeVisible();

    // mark complete
    await card.getByRole("button", { name: "Mark complete" }).click();
    await expect(card.getByRole("button", { name: "Completed" })).toHaveAttribute("aria-pressed", "true");
    await expect(toast(page, "Marked as completed")).toBeVisible();
    await expect(overall).toHaveAttribute("aria-label", `Overall: 1 of ${total}`);
    await expect(page.getByRole("progressbar", { name: "HTML", exact: true })).not.toHaveAttribute("aria-valuenow", "0");
    await page.getByLabel("Completion").selectOption("true");
    await expect.poll(() => items(page).count()).toBe(1);
    await shot(page, "student-interview-filtered");

    // persists after reload
    await page.reload();
    await waitForIdle(page);
    await expect(page.getByRole("progressbar", { name: /^Overall: / })).toHaveAttribute("aria-label", `Overall: 1 of ${total}`);
    await page.getByLabel("Bookmarked only").check();
    await expect.poll(() => items(page).count()).toBe(1);
    const again = items(page).first();
    await expect(titleOf(again)).toHaveText(q);
    await expect(again.getByRole("button", { name: `Remove bookmark: ${q}`, exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(again.getByRole("button", { name: "Completed" })).toHaveAttribute("aria-pressed", "true");
    monitor.expectClean();
  });

  test("[AC8] mock interview steps through predefined questions", async ({ page, monitor }) => {
    await registerViaUI(page, "student", "mock");
    await page.goto("/student/interview");
    await page.getByRole("link", { name: "Start mock interview" }).click();
    await expect(page).toHaveURL(/\/student\/interview\/mock$/);
    await expect(mainHeading(page)).toHaveText("Mock interview practice");
    await page.getByLabel("Number of questions").selectOption("3");
    await page.getByRole("button", { name: "Start practice" }).click();
    for (let i = 1; i <= 3; i++) {
      const region = page.getByRole("region", { name: `Question ${i} of 3` });
      await expect(region).toBeVisible();
      await expect(region.getByRole("heading", { level: 2 })).not.toBeEmpty();
      await region.getByRole("button", { name: "Reveal answer" }).click();
      await expect(region.getByText("Model answer")).toBeVisible();
      if (i === 1) await shot(page, "student-mock-interview");
      await region.getByRole("button", { name: i === 3 ? "Needs practice" : "I got it" }).click();
    }
    const summary = page.getByRole("region", { name: "Mock interview summary" });
    await expect(summary.getByRole("heading", { name: "Session complete" })).toBeVisible();
    await expect(summary).toContainText("You felt confident on 2 of 3 questions.");
    await expect(summary.getByText("Needs more practice")).toBeVisible();
    await summary.getByRole("button", { name: "Mark confident answers as completed" }).click();
    await expect(toast(page, /marked as completed/)).toBeVisible();
    await summary.getByRole("button", { name: "New session" }).click();
    await expect(page.getByRole("button", { name: "Start practice" })).toBeVisible();
    // the two confident answers count towards progress
    await page.goto("/student/interview");
    await expect(page.getByRole("progressbar", { name: /^Overall: / })).toHaveAttribute("aria-label", /^Overall: 2 of \d+$/);
    monitor.expectClean();
  });
});
