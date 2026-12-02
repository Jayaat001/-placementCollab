import { expect, mainHeading, registerViaUI, shot, test, toast, waitForIdle, waitToastsGone } from "./helpers.js";

for (const role of ["student", "user"]) {
  test.describe(`Profile (${role}) [AC14]`, () => {
    test(`[AC14] ${role}: profile edits validate, save and persist after refresh`, async ({ page, monitor }) => {
      const acct = await registerViaUI(page, role, `profile-${role}`);
      await page.goto(`/${role}/profile`);
      await waitForIdle(page);
      await expect(mainHeading(page)).toHaveText("Profile");
      await expect(page.getByLabel(/^Email/)).toHaveValue(acct.email);
      await expect(page.getByLabel(/^Email/)).toBeDisabled();

      // validation
      await page.getByLabel("Graduation year").fill("27");
      await page.getByLabel("Phone").fill("abc");
      await page.getByRole("button", { name: "Save changes" }).click();
      await expect(page.getByText("Enter a 4-digit year between 1990 and 2100")).toBeVisible();
      await expect(page.getByText(/Phone must be 7–15 digits/)).toBeVisible();

      const newName = `${acct.name} Renamed`;
      await page.getByLabel(/^Full name/).fill(newName);
      await page.getByLabel("Phone").fill("+91 98765 43210");
      await page.getByLabel("Graduation year").fill("2027");
      await page.getByLabel("College").fill("E2E College of Engineering");
      await page.getByLabel("Degree").fill("B.Tech CSE");
      await page.getByRole("textbox", { name: "About" }).fill("Profile edited by the E2E suite.");
      await page.getByRole("textbox", { name: "Skills" }).fill("Java, SQL");
      await page.getByRole("button", { name: "Add skill" }).click();
      await page.getByRole("textbox", { name: "Career interests" }).fill("Backend development");
      await page.getByRole("textbox", { name: "Career interests" }).press("Enter");
      await expect(page.getByRole("button", { name: /^Remove skill / })).toHaveCount(2);
      await page.getByRole("button", { name: "Save changes" }).click();
      await expect(toast(page, "Profile updated")).toBeVisible();
      await expect(page.getByRole("button", { name: `Account menu for ${newName}` })).toBeVisible();
      await waitToastsGone(page);
      await shot(page, `${role}-profile-edited`);

      await page.reload();
      await waitForIdle(page);
      await expect(page.getByLabel(/^Full name/)).toHaveValue(newName);
      await expect(page.getByLabel("Phone")).toHaveValue("+91 98765 43210");
      await expect(page.getByLabel("Graduation year")).toHaveValue("2027");
      await expect(page.getByLabel("College")).toHaveValue("E2E College of Engineering");
      await expect(page.getByLabel("Degree")).toHaveValue("B.Tech CSE");
      await expect(page.getByRole("textbox", { name: "About" })).toHaveValue("Profile edited by the E2E suite.");
      await expect(page.getByRole("button", { name: "Remove skill Java" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Remove skill SQL" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Remove interest Backend development" })).toBeVisible();

      // settings reflects the account
      await page.goto(`/${role}/settings`);
      await expect(page.getByRole("definition").filter({ hasText: newName })).toBeVisible();
      monitor.expectClean();
    });
  });
}
