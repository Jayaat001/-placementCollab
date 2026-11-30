import { expect, mainHeading, registerViaUI, shot, test, toast, uniq, waitForIdle } from "./helpers.js";

const preview = (page) => page.getByRole("article", { name: "Resume preview" });
const entry = (page, label) => page.locator("fieldset").filter({ has: page.locator("legend", { hasText: new RegExp(`^${label}$`) }) });

test.describe("Resume builder [AC10][AC14]", () => {
  test("[AC10][AC14] edit, repeatable entries, live preview, templates, save, reopen, export", async ({ page, monitor }) => {
    test.setTimeout(120_000);
    await page.addInitScript(() => {
      window.__printCalls = 0;
      window.print = () => {
        window.__printCalls += 1;
      };
    });
    await registerViaUI(page, "student", "resume");
    await page.goto("/student/resume");
    await waitForIdle(page);
    await expect(mainHeading(page)).toHaveText("Build your resume");
    await expect(page.getByText("No saved resumes yet")).toBeVisible();

    // required-field validation
    await page.getByRole("button", { name: "Save resume" }).click();
    await expect(toast(page, "Please fix the highlighted fields")).toBeVisible();
    await expect(page.getByRole("textbox", { name: /Full name/ })).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByRole("textbox", { name: /^Email/ })).toHaveAttribute("aria-invalid", "true");

    const title = `E2E Resume ${uniq()}`;
    const fullName = "Asha E2E Tester";
    await page.getByRole("textbox", { name: /Resume title/ }).fill(title);
    await page.getByRole("textbox", { name: /Full name/ }).fill(fullName);
    await page.getByRole("textbox", { name: /^Email/ }).fill("asha.e2e@example.com");
    await page.getByRole("textbox", { name: /^Phone/ }).fill("+91 98765 43210");
    await page.getByRole("textbox", { name: "Summary" }).fill("Final-year student focused on full-stack development.");
    await expect(preview(page).getByRole("heading", { level: 2 })).toHaveText(fullName);
    await expect(preview(page)).toContainText("asha.e2e@example.com");
    await expect(preview(page)).toContainText("Final-year student focused on full-stack development.");

    // repeatable entries: add two, remove one
    await page.getByRole("button", { name: "Add education" }).click();
    const edu1 = entry(page, "Education 1");
    await expect(edu1).toBeVisible();
    await edu1.getByRole("textbox", { name: "Degree" }).fill("B.Tech CSE");
    await edu1.getByRole("textbox", { name: "Institution" }).fill("E2E Institute of Technology");
    await page.getByRole("button", { name: "Add education" }).click();
    const edu2 = entry(page, "Education 2");
    await edu2.getByRole("textbox", { name: "Institution" }).fill("Remove Me University");
    await expect(preview(page)).toContainText("E2E Institute of Technology");
    await expect(preview(page)).toContainText("Remove Me University");
    await page.getByRole("button", { name: "Remove education 2" }).click();
    await expect(entry(page, "Education 2")).toHaveCount(0);
    await expect(preview(page)).not.toContainText("Remove Me University");
    await expect(preview(page)).toContainText("E2E Institute of Technology");

    // skills (string list)
    const skills = page.getByRole("textbox", { name: "Skills" });
    await skills.fill("JavaScript, React, Node.js");
    await skills.press("Enter");
    await expect(page.getByRole("button", { name: /^Remove skill / })).toHaveCount(3);
    await expect(preview(page)).toContainText("Node.js");

    // project entry
    await page.getByRole("button", { name: "Add project" }).click();
    await entry(page, "Project 1").getByRole("textbox", { name: "Project title" }).fill("Career Portal");
    await expect(preview(page)).toContainText("Career Portal");

    // templates
    await expect(page.getByRole("radio", { name: "Classic" })).toBeChecked();
    await page.locator("label").filter({ hasText: /^Modern$/ }).click();
    await expect(page.getByRole("radio", { name: "Modern" })).toBeChecked();
    await expect(preview(page).locator("header")).toHaveClass(/bg-primary/);
    await page.locator("label").filter({ hasText: /^Professional$/ }).click();
    await expect(page.getByRole("radio", { name: "Professional" })).toBeChecked();
    await expect(preview(page).locator("header")).toHaveClass(/border-navy/);
    await expect(page.getByRole("progressbar", { name: "Resume completion" })).not.toHaveAttribute("aria-valuenow", "0");
    await shot(page, "student-resume-filled");

    // save
    await page.getByRole("button", { name: "Save resume" }).click();
    await expect(toast(page, "Resume saved")).toBeVisible();
    await expect(page.getByRole("button", { name: "Update resume" })).toBeVisible();
    const savedCard = page.locator("li").filter({ hasText: title });
    await expect(savedCard).toBeVisible();
    await expect(savedCard).toContainText(/professional template/i);

    // export → window.print
    await page.getByRole("button", { name: "Export PDF" }).click();
    expect(await page.evaluate(() => window.__printCalls)).toBe(1);

    // reopen from the server: drop the local draft, reload, start new, then open the saved resume
    // let the debounced (600 ms) draft autosave settle — it records the saved id — then drop the local draft
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("resume.draft") || "{}").id || null)).not.toBeNull();
    await page.waitForTimeout(800);
    await page.evaluate(() => localStorage.removeItem("resume.draft"));
    await page.reload();
    await waitForIdle(page);
    await expect(page.getByRole("textbox", { name: /Full name/ })).toHaveValue("");
    await page.getByRole("button", { name: `Open ${title}` }).click();
    await expect(toast(page, `Loaded`)).toBeVisible();
    await expect(page.getByRole("textbox", { name: /Full name/ })).toHaveValue(fullName);
    await expect(entry(page, "Education 1").getByRole("textbox", { name: "Institution" })).toHaveValue("E2E Institute of Technology");
    await expect(entry(page, "Education 2")).toHaveCount(0);
    await expect(page.getByRole("radio", { name: "Professional" })).toBeChecked();
    await expect(page.getByRole("button", { name: /^Remove skill / })).toHaveCount(3);
    await expect(preview(page).getByRole("heading", { level: 2 })).toHaveText(fullName);

    // edit + update
    await page.getByRole("textbox", { name: /^Phone/ }).fill("+91 90000 11111");
    await page.getByRole("button", { name: "Update resume" }).click();
    await expect(toast(page, "Resume updated")).toBeVisible();

    // local draft survives a reload as well
    await page.waitForTimeout(800); // draft autosave is debounced (600 ms)
    await page.reload();
    await expect(page.getByRole("textbox", { name: /^Phone/ })).toHaveValue("+91 90000 11111");

    // delete the saved resume (with confirm)
    await page.getByRole("button", { name: `Delete ${title}` }).click();
    await page.getByRole("dialog", { name: "Delete resume?" }).getByRole("button", { name: "Delete" }).click();
    await expect(toast(page, "Resume deleted")).toBeVisible();
    await expect(page.getByText("No saved resumes yet")).toBeVisible();
    monitor.expectClean();
  });
});
