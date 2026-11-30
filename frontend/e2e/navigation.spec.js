import { DEMO, SIDEBAR, expect, expectNoErrorState, mainHeading, sessionAs, shot, sidebar, slugify, test, waitForIdle } from "./helpers.js";

const EXTRA_PAGES = {
  student: ["/student/dsa/arrays", "/student/interview/mock", "/student/learning/python"],
  user: ["/user/learning/python"],
  admin: [],
};

test.describe("Sidebar navigation [AC6]", () => {
  for (const role of ["student", "user", "admin"]) {
    test(`[AC6] ${role}: every sidebar item navigates to a working page`, async ({ page, monitor }) => {
      await sessionAs(page, DEMO[role].email);
      await page.goto(SIDEBAR[role][0][1]);
      for (const [label, to] of SIDEBAR[role]) {
        await sidebar(page).getByRole("link", { name: label, exact: true }).click();
        await expect(page, `${label} URL`).toHaveURL(new RegExp(`${to}$`));
        await waitForIdle(page);
        await expect(mainHeading(page), `${label} heading`).toBeVisible();
        await expectNoErrorState(page);
        await expect(sidebar(page).getByRole("link", { name: label, exact: true })).toHaveAttribute("aria-current", "page");
        await expect(page.locator("header").first()).toContainText(label);
        await shot(page, `${role}-${slugify(label)}`);
      }
      monitor.expectClean(`while navigating the ${role} sidebar`);
    });
  }
});

/**
 * Pragmatic "no dead buttons" check: every visible button has an accessible name and is wired up
 * (React onClick handler, or a submit button attached to a form) unless it is disabled; every internal
 * link resolves to a page that is not NotFound / error state.
 */
test.describe("No dead buttons or links [AC17]", () => {
  for (const role of ["student", "user", "admin"]) {
    test(`[AC17] ${role}: visible buttons are named and wired; internal links resolve`, async ({ page, monitor }) => {
      test.setTimeout(240_000);
      await sessionAs(page, DEMO[role].email);
      const pages = [...SIDEBAR[role].map(([, to]) => to), ...EXTRA_PAGES[role]];
      const links = new Map(); // href -> first page seen on
      const problems = [];
      for (const url of pages) {
        await page.goto(url);
        await waitForIdle(page);
        await expect(mainHeading(page)).toBeVisible();
        const buttons = page.locator("button:visible");
        const n = await buttons.count();
        for (let i = 0; i < n; i++) {
          const b = buttons.nth(i);
          const name = ((await b.getAttribute("aria-label")) || (await b.innerText()) || (await b.getAttribute("title")) || "").trim();
          try {
            await expect(b).toHaveAccessibleName(/\S/, { timeout: 2000 });
          } catch {
            problems.push(`${url}: button #${i} has no accessible name (html: ${(await b.evaluate((e) => e.outerHTML)).slice(0, 160)})`);
          }
          const wired = await b.evaluate((el) => {
            if (el.disabled) return "disabled";
            const key = Object.keys(el).find((k) => k.startsWith("__reactProps$"));
            const props = key ? el[key] : {};
            if (typeof props.onClick === "function" || typeof props.onMouseDown === "function") return "ok";
            if (el.type === "submit" && el.form) return "ok";
            return "inert";
          });
          if (wired === "inert") problems.push(`${url}: button "${name}" has no click handler and is not a form submit`);
        }
        const hrefs = await page.locator("a[href]:visible").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
        for (const h of hrefs) {
          if (!h || h.startsWith("#")) continue;
          if (/^https?:/i.test(h)) continue; // external links are not followed
          if (!links.has(h)) links.set(h, url);
        }
      }
      for (const [href, from] of links) {
        await page.goto(href);
        await waitForIdle(page);
        const notFound = await page.getByRole("heading", { name: "Page not found" }).count();
        const err = await page.getByText("We couldn't load this").count();
        if (notFound) problems.push(`link ${href} (found on ${from}) leads to NotFound`);
        if (err) problems.push(`link ${href} (found on ${from}) shows an error state`);
      }
      test.info().annotations.push({ type: "checked-links", description: [...links.keys()].join(", ") });
      expect(problems, problems.join("\n")).toEqual([]);
      monitor.expectClean();
    });
  }
});
