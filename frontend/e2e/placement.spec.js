import { DEMO, expect, mainHeading, registerViaUI, sessionAs, shot, test, toast, waitForIdle } from "./helpers.js";

test.describe("Placement preparation, jobs & application tracker [AC11][AC14]", () => {
  test("[AC14] placement prep shows labelled sample resources and points to Jobs & Drives (no tracker on resources)", async ({ page, monitor }) => {
    await registerViaUI(page, "student", "prep");
    await page.goto("/student/placement");
    await waitForIdle(page);
    await expect(mainHeading(page)).toHaveText("Placement preparation");
    await expect(page.getByText(/marked “Sample data” are illustrative examples/)).toBeVisible();
    await expect(page.getByText(/Nothing here submits an application to a real employer/)).toBeVisible();
    await expect(page.getByText("Sample data", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Add to tracker" })).toHaveCount(0);

    // category tabs
    await page.getByRole("tab", { name: "Company-wise Preparation" }).click();
    await expect(page.getByRole("tab", { name: "Company-wise Preparation" })).toHaveAttribute("aria-selected", "true");
    await waitForIdle(page);
    await expect.poll(async () => {
      const cats = await page.locator("article [data-category]").allInnerTexts();
      return cats.length > 0 && cats.every((c) => c.trim() === "Company-wise Preparation");
    }).toBe(true);
    const card = page.locator("article").first();
    await card.getByRole("button", { name: "View details" }).click();
    await expect(card.getByRole("button", { name: "Show less" })).toHaveAttribute("aria-expanded", "true");

    await page.getByRole("link", { name: /Browse jobs/ }).click();
    await expect(page).toHaveURL(/\/student\/jobs$/);
    monitor.expectClean();
  });

  /** Open the first open job on the board → { title, company } (on the job detail page). */
  async function openFirstJob(page) {
    await page.goto("/student/jobs");
    await waitForIdle(page);
    await expect(mainHeading(page)).toHaveText("Jobs & drives");
    const listings = page.getByRole("list", { name: "Job listings" });
    await expect(listings.getByRole("article").first()).toBeVisible();
    const first = listings.getByRole("article").first();
    const title = (await first.getByRole("heading", { level: 3 }).innerText()).trim();
    await first.getByRole("link", { name: title, exact: true }).click();
    await expect(page).toHaveURL(/\/student\/jobs\/[a-f0-9]{24}$/);
    await waitForIdle(page);
    await expect(mainHeading(page)).toHaveText(title);
    const company = (await page.locator("header.card p").first().innerText()).trim();
    return { title, company };
  }

  test("[AC11][AC14] save a job, apply, withdraw — actions drive the status; notes + timeline persist", async ({ page, monitor }) => {
    await registerViaUI(page, "student", "jobs");
    await page.goto("/student/jobs");
    await waitForIdle(page);
    await expect(page.getByText(/sample opportunities at fictional companies/i)).toBeVisible();
    // filters update the result list
    await page.getByRole("tab", { name: "All" }).click();
    await waitForIdle(page);
    await page.getByRole("tab", { name: "Open" }).click();
    await waitForIdle(page);
    // every student card carries a one-line next-step hint
    await expect(page.getByRole("list", { name: "Job listings" }).getByRole("article").first()).toContainText(/Interested in this role\?|Apply soon/);

    const { title, company } = await openFirstJob(page);
    await expect(page.getByRole("heading", { name: "Selection process" })).toBeVisible();
    await expect(page.getByRole("complementary", { name: "Key facts" })).toBeVisible();
    await expect(page.getByText(/nothing is sent to a real employer/i)).toBeVisible();
    await expect(page.getByRole("region", { name: "Next steps" })).toBeVisible();

    // Save (tracker) → status Saved, next steps ask to apply
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(toast(page, "Saved to your applications")).toBeVisible();
    await expect(page.getByText("Your application · Saved")).toBeVisible();
    await expect(page.getByRole("region", { name: "Next steps" })).toContainText(/haven't applied yet|Apply before it closes/);

    // Apply now (PATCH action) → Applied, progress + timeline appear
    await page.getByRole("button", { name: "Apply now" }).first().click();
    await expect(toast(page, `Applied to ${company}`)).toBeVisible();
    await expect(page.getByText("Your application · Applied")).toBeVisible();
    await expect(page.getByRole("region", { name: "Next steps" })).toContainText("awaiting shortlist");
    await expect(page.getByRole("list", { name: "Selection progress" })).toBeVisible();
    await expect(page.getByRole("list", { name: "Status timeline" })).toContainText("Applied");
    await shot(page, "student-job-detail");

    await page.getByRole("link", { name: /View in tracker/ }).click();
    await expect(page).toHaveURL(/\/student\/applications$/);
    await waitForIdle(page);
    await expect(mainHeading(page)).toHaveText("My applications");
    // read-only pipeline: no status selects, no drag and drop
    await expect(page.getByLabel(`Status for ${title} at ${company}`, { exact: true })).toHaveCount(0);
    await expect(page.locator('[draggable="true"]')).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Applied column" })).toContainText(title);
    await expect(page.getByRole("button", { name: `Remove: ${title} at ${company}` })).toHaveCount(0);

    // drawer: next steps, notes + attributed timeline
    await page.getByRole("button", { name: `Open details: ${title} at ${company}` }).first().click();
    const drawer = page.getByRole("dialog", { name: `${title} at ${company}` });
    await expect(drawer.getByRole("region", { name: "Next steps" })).toBeVisible();
    await expect(drawer.getByRole("list", { name: "Status timeline" })).toContainText("You");
    await drawer.getByLabel(`Notes for ${company}`).fill("E2E round 1 on Monday");
    await drawer.getByRole("button", { name: "Save notes" }).click();
    await expect(toast(page, "Notes saved")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await shot(page, "student-applications-board");

    // Withdraw (confirm) → Closed column, then Remove becomes available
    await page.getByRole("button", { name: `Withdraw: ${title} at ${company}` }).click();
    await page.getByRole("dialog", { name: "Withdraw your application?" }).getByRole("button", { name: "Withdraw" }).click();
    await expect(toast(page, "Application withdrawn")).toBeVisible();
    await expect(page.getByRole("region", { name: "Closed column" })).toContainText(title);
    await expect(page.getByRole("region", { name: "Closed column" })).toContainText("Withdrawn");

    // list view mirrors it; state + notes persist after reload
    await page.getByRole("tab", { name: "List" }).click();
    await expect(page.getByRole("table", { name: "Tracked applications" })).toContainText(title);
    await page.reload();
    await waitForIdle(page);
    await expect(page.getByRole("table", { name: "Tracked applications" })).toContainText("Withdrawn");
    await page.getByRole("button", { name: `Open details: ${title} at ${company}` }).first().click();
    await expect(page.getByRole("dialog").getByLabel(`Notes for ${company}`)).toHaveValue("E2E round 1 on Monday");
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: `Remove: ${title} at ${company}` }).click();
    await page.getByRole("dialog", { name: "Remove from your applications?" }).getByRole("button", { name: "Remove" }).click();
    await expect(toast(page, "Removed from your applications")).toBeVisible();

    // progress page still renders the tracker chart
    await page.goto("/student/progress");
    await expect(page.getByRole("region", { name: "Placement tracker by status" })).toBeVisible();
    monitor.expectClean();
  });

  test("[AC11] recruiter (admin) shortlists and schedules a round → the student sees it", async ({ page, browser, monitor }) => {
    test.setTimeout(120_000);
    const student = await registerViaUI(page, "student", "pipeline");
    const { title, company } = await openFirstJob(page);
    await page.getByRole("button", { name: "Apply now" }).first().click();
    await expect(page.getByText("Your application · Applied")).toBeVisible();

    // Admin in a separate browser context
    const adminCtx = await browser.newContext();
    const admin = await adminCtx.newPage();
    await sessionAs(admin, DEMO.admin.email);
    await admin.goto(`/admin/applications?q=${encodeURIComponent(student.email)}`);
    await waitForIdle(admin);
    await expect(mainHeading(admin)).toHaveText("Applications");
    const row = admin.getByRole("table", { name: "Student applications" }).getByRole("row").filter({ hasText: student.name });
    await expect(row).toContainText("Applied");

    // 1) Shortlist with a message
    await row.getByRole("button", { name: /^Update status:/ }).click();
    let drawer = admin.getByRole("dialog", { name: new RegExp(`Update status: ${student.name}`) });
    await expect(drawer.getByRole("radio")).toHaveCount(2); // Shortlisted | Rejected only
    await drawer.getByRole("radio", { name: /Shortlist/ }).check();
    await drawer.getByLabel(/Message to the student/).fill("Shortlisted for the online assessment (E2E sample)");
    await drawer.getByRole("button", { name: "Update status" }).click();
    await expect(toast(admin, `${student.name} moved to Shortlisted`)).toBeVisible();
    await expect(drawer).toBeHidden();
    await expect(row).toContainText("Shortlisted");

    // 2) Schedule the first interview round (round is required)
    await row.getByRole("button", { name: /^Update status:/ }).click();
    drawer = admin.getByRole("dialog", { name: new RegExp(`Update status: ${student.name}`) });
    await drawer.getByRole("radio", { name: /Schedule interview round/ }).check();
    const roundSelect = drawer.getByLabel(/^Interview round/);
    await roundSelect.selectOption("");
    await drawer.getByRole("button", { name: "Update status" }).click();
    await expect(drawer.getByText("Choose the interview round")).toBeVisible();
    await roundSelect.selectOption({ index: 1 });
    await drawer.getByRole("button", { name: "Update status" }).click();
    await expect(toast(admin, `${student.name} moved to Interview`)).toBeVisible();
    await expect(row).toContainText("Interview");
    await shot(admin, "admin-applications");
    await adminCtx.close();

    // Student sees the recruiter's updates
    await page.goto("/student/applications");
    await waitForIdle(page);
    await expect(page.getByRole("region", { name: "Interview column" })).toContainText(title);
    await page.getByRole("button", { name: `Open details: ${title} at ${company}` }).first().click();
    const drawerS = page.getByRole("dialog", { name: `${title} at ${company}` });
    const timeline = drawerS.getByRole("list", { name: "Status timeline" });
    await expect(timeline).toContainText("Recruiter");
    await expect(timeline).toContainText("Shortlisted for the online assessment (E2E sample)");
    await expect(drawerS.getByRole("region", { name: "Next steps" })).toContainText("Up next");
    await expect(drawerS.getByRole("list", { name: "Selection progress" }).locator('[aria-current="step"]')).toHaveCount(1);
    await page.keyboard.press("Escape");

    // Bell lists the recruiter updates; dashboard shows them too
    await page.goto("/student/dashboard");
    await waitForIdle(page);
    await expect(page.getByRole("region", { name: "Application updates" })).toContainText(company);
    await page.getByRole("button", { name: /^Notifications \(.*new update/ }).click();
    await expect(page.getByRole("dialog", { name: "Notifications" }).getByRole("list", { name: "Application updates" })).toContainText(company);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: /new update/ })).toHaveCount(0);
    monitor.expectClean();
  });
});
