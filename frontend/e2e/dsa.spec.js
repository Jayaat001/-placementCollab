import { expect, mainHeading, registerViaUI, shot, test, toast, waitForIdle } from "./helpers.js";

const TOPICS = ["Arrays", "Strings", "Linked Lists", "Stacks", "Queues", "Searching", "Sorting", "Recursion", "Trees", "Binary Search Trees", "Graphs", "Dynamic Programming", "Greedy Algorithms", "Hashing"];

const questionItems = (page) => page.locator('ul[aria-label="Questions"] > li');
const titleOf = (li) => li.locator("h3 button");
const difficultyOf = (li) => li.locator("article .badge").first();

test.describe("DSA preparation [AC7][AC14]", () => {
  test("[AC7][AC14] topics, search, difficulty filter, bookmark, mark solved, progress and persistence", async ({ page, monitor }) => {
    test.setTimeout(120_000);
    await registerViaUI(page, "student", "dsa");
    await page.goto("/student/dsa");
    await waitForIdle(page);
    await expect(mainHeading(page)).toHaveText("Data Structures & Algorithms");
    const topicLinks = page.getByRole("link", { name: /^Practise: / });
    await expect(topicLinks).toHaveCount(14);
    for (const t of TOPICS) await expect(page.getByRole("link", { name: `Practise: ${t}`, exact: true })).toBeVisible();
    const overall = page.getByRole("region", { name: "Overall DSA progress" });
    await expect(overall).toContainText(/0\s*of \d+ solved/);
    const totalAll = Number((await overall.innerText()).match(/of (\d+) solved/)[1]);

    // open a topic
    await page.getByRole("link", { name: "Practise: Arrays", exact: true }).click();
    await expect(page).toHaveURL(/\/student\/dsa\/arrays$/);
    await expect(mainHeading(page)).toHaveText("Arrays");
    await expect(questionItems(page).first()).toBeVisible();
    const topicProgress = page.getByRole("progressbar", { name: /of \d+ solved/ });
    await expect(topicProgress).toHaveAttribute("aria-label", /^0 of \d+ solved$/);
    const topicTotal = Number((await topicProgress.getAttribute("aria-label")).match(/of (\d+)/)[1]);
    const count = await questionItems(page).count();
    expect(count).toBeGreaterThanOrEqual(3);

    const first = questionItems(page).first();
    const title = (await titleOf(first).innerText()).trim();
    const firstDifficulty = (await difficultyOf(first).innerText()).trim();

    // expand Q&A + reveal solution
    await titleOf(first).click();
    await expect(titleOf(first)).toHaveAttribute("aria-expanded", "true");
    const showSolution = first.getByRole("button", { name: "Show solution" });
    if (await showSolution.count()) {
      await showSolution.click();
      await expect(first.getByText("Solution", { exact: true })).toBeVisible();
    }

    // search
    await page.getByRole("searchbox", { name: "Search questions by title" }).fill(title);
    await expect.poll(async () => (await questionItems(page).allInnerTexts()).every((t) => t.includes(title)) && (await questionItems(page).count()) >= 1).toBe(true);
    await expect.poll(() => questionItems(page).count()).toBeLessThanOrEqual(count);
    await page.getByRole("button", { name: "Clear search" }).click();
    await expect.poll(() => questionItems(page).count()).toBe(count);

    // difficulty filter
    await page.getByLabel("Difficulty", { exact: true }).selectOption(firstDifficulty);
    await expect.poll(async () => {
      const ds = await page.locator('ul[aria-label="Questions"] > li article .badge:first-child').allInnerTexts();
      return ds.length > 0 && ds.every((d) => d.trim() === firstDifficulty);
    }).toBe(true);
    const other = ["Easy", "Medium", "Hard"].find((d) => d !== firstDifficulty);
    await page.getByLabel("Difficulty", { exact: true }).selectOption(other);
    await expect(page.getByText(title, { exact: true })).toHaveCount(0);
    await page.getByLabel("Difficulty", { exact: true }).selectOption("");
    await expect.poll(() => questionItems(page).count()).toBe(count);

    // bookmark toggles on → off → on
    await page.getByRole("button", { name: `Bookmark: ${title}`, exact: true }).click();
    await expect(page.getByRole("button", { name: `Remove bookmark: ${title}`, exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(toast(page, "Bookmarked")).toBeVisible();
    await page.getByRole("button", { name: `Remove bookmark: ${title}`, exact: true }).click();
    await expect(page.getByRole("button", { name: `Bookmark: ${title}`, exact: true })).toHaveAttribute("aria-pressed", "false");
    await page.getByRole("button", { name: `Bookmark: ${title}`, exact: true }).click();
    await expect(page.getByRole("button", { name: `Remove bookmark: ${title}`, exact: true })).toBeVisible();
    await page.getByLabel("Bookmarked only").check();
    await expect.poll(() => questionItems(page).count()).toBe(1);
    await expect(titleOf(questionItems(page).first())).toHaveText(title);
    await page.getByLabel("Bookmarked only").uncheck();
    await expect.poll(() => questionItems(page).count()).toBe(count);

    // mark solved
    await page.getByLabel(`Status for ${title}`, { exact: true }).selectOption("Solved");
    await expect(toast(page, "Marked as Solved")).toBeVisible();
    await expect(topicProgress).toHaveAttribute("aria-label", `1 of ${topicTotal} solved`);
    await page.getByLabel("Status", { exact: true }).selectOption("Solved");
    await expect.poll(() => questionItems(page).count()).toBe(1);
    await page.getByLabel("Status", { exact: true }).selectOption("");
    await shot(page, "student-dsa-topic");

    // persists after reload
    await page.reload();
    await waitForIdle(page);
    await expect(page.getByLabel(`Status for ${title}`, { exact: true })).toHaveValue("Solved");
    await expect(page.getByRole("button", { name: `Remove bookmark: ${title}`, exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("progressbar", { name: /of \d+ solved/ })).toHaveAttribute("aria-label", `1 of ${topicTotal} solved`);

    // overall progress reflects it
    await page.getByRole("link", { name: "All topics" }).click();
    await expect(page.getByRole("region", { name: "Overall DSA progress" })).toContainText(new RegExp(`1\\s*of ${totalAll} solved`));
    await expect(page.getByRole("progressbar", { name: `1 of ${topicTotal} solved` })).toBeVisible();
    await page.goto("/student/progress");
    await waitForIdle(page);
    await expect(page.getByText(`1 / ${totalAll}`).first()).toBeVisible();
    monitor.expectClean();
  });
});
