import { expect, mainHeading, registerViaUI, shot, test, waitForIdle } from "./helpers.js";

test.describe("Aptitude practice tests", () => {
  test("take a timed set: answer, mark for review, submit with confirm, review the result", async ({ page, monitor }) => {
    await registerViaUI(page, "student", "practice");
    await page.goto("/student/practice");
    await waitForIdle(page);
    await expect(mainHeading(page)).toHaveText("Aptitude practice");

    // start the first set
    const start = page.getByRole("link", { name: /^Start test: / }).first();
    await expect(start).toBeVisible();
    await start.click();
    await expect(page).toHaveURL(/\/student\/practice\/[a-z0-9-]+$/);
    await waitForIdle(page);
    await page.getByRole("button", { name: "Start test" }).click();
    await expect(page.getByRole("timer")).toBeVisible();

    // answer Q1, leave Q2 marked for review
    const q1 = page.getByRole("region", { name: /^Question 1 of / });
    await q1.locator("label").filter({ has: page.getByRole("radio") }).first().click();
    await expect(q1.getByRole("radio").first()).toBeChecked();
    await page.getByRole("button", { name: /^Next/ }).click();
    await page.getByRole("button", { name: /Mark for review/ }).click();
    const palette = page.getByRole("complementary", { name: "Question palette" });
    await expect(palette.getByRole("button", { name: /^Question 1 \(answered/ })).toBeVisible();
    await expect(palette.getByRole("button", { name: /^Question 2 \(.*marked for review/ })).toBeVisible();
    await shot(page, "student-practice-runner");

    await page.getByRole("button", { name: "Submit test" }).first().click();
    const confirm = page.getByRole("dialog", { name: "Submit your test?" });
    await expect(confirm).toContainText(/unanswered/i);
    await confirm.getByRole("button", { name: "Submit", exact: true }).click();

    await expect(page).toHaveURL(/\/student\/practice\/attempts\/[a-f0-9]{24}$/);
    await waitForIdle(page);
    await expect(page.getByText("Correct answer").first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Back to practice/ }).first()).toHaveAttribute("href", "/student/practice");
    await shot(page, "student-practice-result");

    // the attempt appears in recent attempts
    await page.getByRole("link", { name: /Back to practice/ }).first().click();
    await waitForIdle(page);
    await expect(page.getByRole("link", { name: /^Retake: / }).first()).toBeVisible();
    monitor.expectClean();
  });
});
