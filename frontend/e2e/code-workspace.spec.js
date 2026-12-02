import { expect, mainHeading, registerViaUI, shot, test, waitForIdle } from "./helpers.js";

const editorContent = (page) => page.locator(".cm-content").first();

/** Replace the editor's text (insertText avoids CodeMirror's auto-closing brackets). */
async function setCode(page, code) {
  await editorContent(page).click();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("Delete");
  await page.keyboard.insertText(code);
}

test.describe("DSA code workspace [v3]", () => {
  test("write JavaScript, autosave, run it in a worker, reload → draft persisted", async ({ page, monitor }) => {
    test.setTimeout(120_000);
    await registerViaUI(page, "student", "code");
    await page.goto("/student/dsa/arrays");
    await waitForIdle(page);
    await expect(mainHeading(page)).toHaveText("Arrays");

    // every question links to the workspace
    const solve = page.getByRole("link", { name: /^Solve: / }).first();
    const title = (await solve.getAttribute("aria-label")).replace(/^Solve: /, "");
    await solve.click();
    await expect(page).toHaveURL(/\/student\/dsa\/arrays\/[a-f0-9]{24}$/);
    await waitForIdle(page);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(editorContent(page)).toBeVisible();
    await expect(editorContent(page)).toContainText(title); // starter template comment
    await expect(page.getByText("Code is saved to your account. It isn't graded against hidden tests.", { exact: false })).toBeVisible();

    // type + autosave (debounced) → "Saved"; Not Started becomes Attempted
    await setCode(page, 'function add(a, b) { return a + b }\nconsole.log("sum", add(2, 3))\nconsole.log({ ok: true, list: [1, 2] })');
    await expect(page.getByText("Unsaved changes")).toBeVisible();
    await expect(page.getByText(/Saved · /)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByRole("region", { name: "Problem" }).getByText("Attempted", { exact: true })).toBeVisible();

    // run in the browser
    await page.getByRole("button", { name: "Run code (console)" }).click();
    const out = page.getByRole("log", { name: "Program output" });
    await expect(out).toContainText("sum 5");
    await expect(out).toContainText("{ ok: true, list: [1, 2] }");
    await expect(out).toContainText("Finished");
    await shot(page, "student-code-workspace");

    // runtime error with a line number
    await setCode(page, "const a = 1\nnull.boom");
    await page.getByRole("button", { name: "Run code (console)" }).click();
    await expect(out).toContainText(/Uncaught TypeError: .*\(line 2/);

    // infinite loop → hard timeout
    await setCode(page, "while (true) {}");
    await page.getByRole("button", { name: "Run code (console)" }).click();
    await expect(out).toContainText("Time limit exceeded", { timeout: 10_000 });

    // user code has no network access
    await setCode(page, 'try { fetch("/") } catch (e) { console.log(e.message) }');
    await page.getByRole("button", { name: "Run code (console)" }).click();
    await expect(out).toContainText("fetch is disabled in the code runner");

    // Ctrl/Cmd+S saves immediately, then reload restores the draft
    await setCode(page, "// persisted draft\nconsole.log(42)");
    await page.keyboard.press("ControlOrMeta+S");
    await expect(page.getByText(/Saved · /)).toBeVisible({ timeout: 10_000 });
    await page.reload();
    await waitForIdle(page);
    await expect(editorContent(page)).toContainText("// persisted draft");

    // other languages: saved but not runnable
    await page.getByLabel("Language").selectOption("python");
    await expect(page.getByRole("button", { name: "Run code (console)" })).toBeDisabled();
    await expect(out).toContainText("Running Python isn't supported in the browser — your code is saved");
    await expect(editorContent(page)).toContainText(`# ${title}`);
    await page.getByLabel("Language").selectOption("javascript");
    await expect(editorContent(page)).toContainText("// persisted draft");

    // reset to template (confirm)
    await page.getByRole("button", { name: "Reset to template" }).click();
    await page.getByRole("dialog", { name: "Reset your JavaScript code?" }).getByRole("button", { name: "Reset code" }).click();
    await expect(editorContent(page)).not.toContainText("// persisted draft");
    await expect(page.getByText("Starter template", { exact: true })).toBeVisible();

    // the topic page shows the "Code saved" indicator only while a draft exists
    await page.getByRole("link", { name: /^Arrays$/ }).first().click();
    await waitForIdle(page);
    await expect(page.getByRole("link", { name: `Solve: ${title}` })).toBeVisible();
    monitor.expectClean();
  });
});
