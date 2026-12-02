import { DEMO, apiLogin, expect, mainHeading, sessionAs, shot, test, toast, uniq, waitForIdle, waitToastsGone } from "./helpers.js";

const rows = (page) => page.locator("table tbody tr");

async function search(page, label, text) {
  const box = page.getByRole("searchbox", { name: label });
  await box.fill(text);
}

test.describe("Admin: user management [AC12]", () => {
  test("[AC12] users table search + role filter (read-only)", async ({ page, monitor }) => {
    await sessionAs(page, DEMO.admin.email);
    await page.goto("/admin/users");
    await waitForIdle(page);
    await expect(mainHeading(page)).toHaveText("User management");
    await expect(rows(page).first()).toBeVisible();
    await search(page, "Search users by name or email", "demo.dev");
    await expect.poll(async () => {
      const t = await rows(page).allInnerTexts();
      return t.length === 3 && t.every((r) => r.includes("@demo.dev"));
    }).toBe(true);
    await page.getByRole("button", { name: "Clear search" }).click();
    await page.getByLabel("Role", { exact: true }).selectOption("student");
    await expect.poll(async () => {
      const vals = await page.locator("table tbody select").evaluateAll((ss) => ss.map((s) => s.value));
      return vals.length > 0 && vals.every((v) => v === "student");
    }).toBe(true);
    await page.getByLabel("Role", { exact: true }).selectOption("admin");
    await expect(page.locator("table tbody tr", { hasText: "admin@demo.dev" })).toBeVisible();
    await shot(page, "admin-users-filtered");
    monitor.expectClean();
  });

  test("[AC12] create user, change role, toggle active, edit, delete (with confirm)", async ({ page, monitor }) => {
    await sessionAs(page, DEMO.admin.email);
    await page.goto("/admin/users");
    await waitForIdle(page);
    const id = uniq();
    const name = `E2E Managed ${id}`;
    const email = `e2e-admin-created-${id}@e2e.test`;

    await page.getByRole("button", { name: "Add user" }).click();
    const dlg = page.getByRole("dialog", { name: "Add user" });
    await expect(dlg).toBeVisible();
    await dlg.getByRole("button", { name: "Create user" }).click();
    await expect(dlg.getByText("Name is required")).toBeVisible();
    await dlg.getByLabel(/^Name/).fill(name);
    await dlg.getByLabel(/^Email/).fill(email);
    await dlg.getByLabel(/^Password/).fill("E2e@12345");
    await dlg.getByLabel(/^Role/).selectOption("student");
    await dlg.getByRole("button", { name: "Create user" }).click();
    await expect(toast(page, "User created")).toBeVisible();
    await expect(dlg).toBeHidden();

    await search(page, "Search users by name or email", email);
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page).first()).toContainText(name);

    // change role inline
    await page.getByLabel(`Role for ${name}`).selectOption("user");
    await expect(toast(page, "Role changed to General User")).toBeVisible();
    await expect(page.getByLabel(`Role for ${name}`)).toHaveValue("user");

    // toggle active
    await page.getByRole("switch", { name: `Deactivate ${name}` }).click();
    await expect(toast(page, "User deactivated")).toBeVisible();
    await expect(page.getByRole("switch", { name: `Activate ${name}` })).toHaveAttribute("aria-checked", "false");
    // a deactivated account cannot log in
    const res = await fetch("http://localhost:5000/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: "E2e@12345" }) });
    expect(res.status).toBe(403);
    await page.getByRole("switch", { name: `Activate ${name}` }).click();
    await expect(page.getByRole("switch", { name: `Deactivate ${name}` })).toHaveAttribute("aria-checked", "true");

    // edit via modal
    await page.getByRole("button", { name: `Edit ${name}` }).click();
    const edit = page.getByRole("dialog", { name: "Edit user" });
    await expect(edit).toContainText(email);
    const renamed = `${name} Edited`;
    await edit.getByLabel(/^Name/).fill(renamed);
    await edit.getByLabel(/^Role/).selectOption("admin");
    await edit.getByRole("button", { name: "Save changes" }).click();
    await expect(toast(page, "User updated")).toBeVisible();
    await expect(rows(page).first()).toContainText(renamed);
    await expect(page.getByLabel(`Role for ${renamed}`)).toHaveValue("admin");

    // reload: persisted
    await page.reload();
    await search(page, "Search users by name or email", email);
    await expect(page.getByLabel(`Role for ${renamed}`)).toHaveValue("admin");

    // delete: cancel first, then confirm
    await page.getByRole("button", { name: `Delete ${renamed}` }).click();
    const confirm = page.getByRole("dialog", { name: "Delete user?" });
    await confirm.getByRole("button", { name: "Cancel" }).click();
    await expect(confirm).toBeHidden();
    await expect(rows(page)).toHaveCount(1);
    await page.getByRole("button", { name: `Delete ${renamed}` }).click();
    await confirm.getByRole("button", { name: "Delete" }).click();
    await expect(toast(page, "User deleted")).toBeVisible();
    await expect(page.getByText("No users found")).toBeVisible();
    monitor.expectClean();
  });

  test("[AC12] admin cannot demote, deactivate or delete themselves", async ({ page, monitor }) => {
    monitor.allow(/admin\/users\/[a-f0-9]+ -> 400|status of 400/);
    await sessionAs(page, DEMO.admin.email);
    await page.goto("/admin/users");
    await waitForIdle(page);
    await search(page, "Search users by name or email", DEMO.admin.email);
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page).first()).toContainText("(you)");

    await page.getByLabel("Role for Demo Admin").selectOption("student");
    await expect(toast(page, "You cannot change your own role")).toBeVisible();
    await expect(page.getByLabel("Role for Demo Admin")).toHaveValue("admin");

    await page.getByRole("switch", { name: "Deactivate Demo Admin" }).click();
    await expect(toast(page, "You cannot deactivate your own account")).toBeVisible();
    await expect(page.getByRole("switch", { name: "Deactivate Demo Admin" })).toHaveAttribute("aria-checked", "true");

    await page.getByRole("button", { name: "Delete Demo Admin" }).click();
    await page.getByRole("dialog", { name: "Delete user?" }).getByRole("button", { name: "Delete" }).click();
    await expect(toast(page, "You cannot delete your own account")).toBeVisible();

    // server-side state unchanged
    const { user } = await apiLogin(DEMO.admin.email);
    expect(user.role).toBe("admin");
    expect(user.isActive).toBe(true);
    monitor.expectClean();
  });
});

/** Create → search → edit → delete one record through a CrudManager screen. */
async function crudCycle(page, { url, tab, entity, plural, fill, nameField, searchLabel }) {
  await page.goto(url);
  await waitForIdle(page);
  if (tab) await page.getByRole("tab", { name: tab, exact: true }).click();
  const lower = entity.toLowerCase();
  const name = `E2E ${entity} ${uniq()}`;

  await page.getByRole("button", { name: `Add ${lower}` }).click();
  const add = page.getByRole("dialog", { name: `Add ${lower}` });
  await expect(add).toBeVisible();
  await add.getByRole("button", { name: `Create ${lower}` }).click();
  await expect(add.getByText("is required").first()).toBeVisible(); // client-side validation
  await add.getByLabel(new RegExp(`^${nameField}`)).fill(name);
  await fill(add);
  await add.getByRole("button", { name: `Create ${lower}` }).click();
  await expect(toast(page, `${entity} created`)).toBeVisible();
  await expect(add).toBeHidden();

  await page.getByRole("searchbox", { name: searchLabel }).fill(name);
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText(name);

  await page.getByRole("button", { name: `Edit ${name}`, exact: true }).click();
  const edit = page.getByRole("dialog", { name: `Edit ${lower}` });
  await expect(edit.getByLabel(new RegExp(`^${nameField}`))).toHaveValue(name);
  const renamed = `${name} edited`;
  await edit.getByLabel(new RegExp(`^${nameField}`)).fill(renamed);
  await edit.getByRole("button", { name: "Save changes" }).click();
  await expect(toast(page, `${entity} updated`)).toBeVisible();
  await page.getByRole("searchbox", { name: searchLabel }).fill(renamed);
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText(renamed);
  await shot(page, `admin-crud-${plural}`);

  await waitToastsGone(page);
  await page.getByRole("button", { name: `Delete ${renamed}`, exact: true }).click();
  await page.getByRole("dialog", { name: `Delete ${lower}?` }).getByRole("button", { name: "Delete" }).click();
  await expect(toast(page, `${entity} deleted`)).toBeVisible();
  await expect(page.getByText(`No ${lower}s found`)).toBeVisible();
  return renamed;
}

test.describe("Admin: content CRUD [AC12]", () => {
  test("[AC12] DSA question: create → edit → delete", async ({ page, monitor }) => {
    await sessionAs(page, DEMO.admin.email);
    await crudCycle(page, {
      url: "/admin/dsa",
      tab: "Questions",
      entity: "Question",
      plural: "dsa-questions",
      nameField: "Title",
      searchLabel: "Search questions",
      fill: async (d) => {
        await d.getByLabel(/^Topic/).selectOption({ label: "Arrays" });
        await d.getByLabel(/^Difficulty/).selectOption("Medium");
        await d.getByLabel(/^Description/).fill("E2E description");
        await d.getByLabel(/^Solution/).fill("E2E solution");
        await d.getByLabel(/^Tags/).fill("e2e, test");
      },
    });
    monitor.expectClean();
  });

  test("[AC12] interview question: create → edit → delete", async ({ page, monitor }) => {
    await sessionAs(page, DEMO.admin.email);
    await crudCycle(page, {
      url: "/admin/interview",
      tab: "Questions",
      entity: "Question",
      plural: "interview-questions",
      nameField: "Question",
      searchLabel: "Search questions",
      fill: async (d) => {
        await d.getByLabel(/^Category/).selectOption({ label: "JavaScript" });
        await d.getByLabel(/^Difficulty/).selectOption("Easy");
        await d.getByLabel(/^Answer/).fill("E2E answer text");
      },
    });
    monitor.expectClean();
  });

  test("[AC12] placement resource: create → edit → delete", async ({ page, monitor }) => {
    await sessionAs(page, DEMO.admin.email);
    await crudCycle(page, {
      url: "/admin/placement",
      entity: "Resource",
      plural: "placement-resources",
      nameField: "Company / title",
      searchLabel: "Search resources",
      fill: async (d) => {
        await d.getByLabel(/^Role/).fill("E2E Analyst");
        await d.getByLabel(/^Category/).selectOption({ label: "Quantitative Aptitude" });
        await d.getByLabel(/^Description/).fill("E2E placement resource");
        await expect(d.getByRole("checkbox", { name: /Mark as sample data/ })).toBeChecked();
      },
    });
    monitor.expectClean();
  });

  test("[AC12] learning topic: create → edit → delete", async ({ page, monitor }) => {
    await sessionAs(page, DEMO.admin.email);
    await crudCycle(page, {
      url: "/admin/learning",
      tab: "Topics",
      entity: "Topic",
      plural: "learning-topics",
      nameField: "Title",
      searchLabel: "Search topics",
      fill: async (d) => {
        await d.getByLabel(/^Path/).selectOption({ label: "Python" });
        await d.getByLabel(/^Order/).fill("99");
        await d.getByLabel(/^Notes/).fill("E2E notes");
        await d.getByLabel(/^Exercises/).fill("Exercise one\nExercise two");
      },
    });
    monitor.expectClean();
  });
});
