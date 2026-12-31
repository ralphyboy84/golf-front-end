import { test, expect } from "@playwright/test";

async function visit(page, signedIn = false, failWishlist = false) {
  const courses = {
    anstruther: {
      name: "Anstruther",
      region: "fife",
      coursetype: "links",
      category: "d",
      ralph_recommends: 1,
      nineHoler: 1,
      location: { lat: 56.22, lon: -2.72 },
    },
    crudenbay: {
      name: "Cruden Bay",
      region: "aberdeen",
      coursetype: "links",
      category: "b",
      top100: "1",
      played: 1,
      location: { lat: 57.41, lon: -1.85 },
    },
    test: {
      name: "Sample inland course",
      region: "fife",
      coursetype: "nonlinks",
      category: "a",
      location: { lat: 0, lon: 0 },
    },
  };
  for (let i = 1; i <= 12; i++)
    courses["extra" + i] = {
      name: "Test club " + i,
      region: "angus",
      category: "c",
      coursetype: "links",
      location: { lat: 56.48, lon: -2.77 },
    };
  courses.extra1.name = "Carnoustie - Championship";
  courses.extra1.top100 = "1";
  courses.extra2.name = "Carnoustie - Buddon";
  for (const c of Object.values(courses)) c.loggedIn = Number(signedIn);
  await page.route("https://tile.openstreetmap.org/**", (r) => r.abort());
  await page.route("**/api/getLoggedInUser.php*", (r) =>
    r.fulfill({ json: signedIn ? { username: "ralphy" } : {} }),
  );
  await page.route("**/api/getCourses.php*", (r) => {
    const id = new URL(r.request().url()).searchParams.get("courseId");
    return r.fulfill({ json: id ? { [id]: courses[id] } : courses });
  });
  await page.route("**/api/wishlist.php*", (r) =>
    r.fulfill({
      status: failWishlist ? 500 : 200,
      json: { courses: [{ id: "anstruther" }] },
    }),
  );
  await page.goto("/courseDirectory");
  await expect(page.locator("#directoryTotal")).toHaveText("15 courses");
}

test("guests can combine filters, browse results and clear an empty search", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await visit(page);
  await expect(page.locator("#dir-played")).toHaveCount(0);
  await expect(page.locator("#resultsDiv article")).toHaveCount(12);
  await page.getByText(/Show more courses/).click();
  await expect(page.locator("#resultsDiv article")).toHaveCount(15);
  await page.getByText("Filter courses", { exact: false }).first().click();
  await page.locator("#dir-region").selectOption("fife");
  await page.locator("#dir-type").selectOption("Links");
  await page.locator("#directoryApply").click();
  await page.getByRole("button", { name: "Hidden Gems", exact: true }).click();
  await expect(page.locator("#directoryCount")).toHaveText("3 active");
  await expect(page.locator("#resultsDiv article")).toHaveCount(1);
  await expect(page.locator("#resultsDiv h3")).toHaveText("Anstruther");
  await page.locator('[data-key="top"]').click();
  await expect(page.locator("#resultsDiv")).toContainText("No courses match");
  await page.getByRole("button", { name: "Clear all" }).click();
  await expect(page.locator("#directoryTotal")).toHaveText("15 courses");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
});

test("signed-in golfers can open a map result and return to the same map and filters", async ({
  page,
}) => {
  await visit(page, true);
  await page.locator('[data-key="played"]').click();
  await expect(page.locator("#directoryTotal")).toHaveText("14 courses");
  await page.locator('[data-key="wish"]').click();
  await expect(page.locator("#directoryTotal")).toHaveText("1 course");
  await page.locator('[data-view="map"]').click();
  await page.locator(".directory-pin").click();
  await page.getByRole("link", { name: "View Course – Anstruther" }).click();
  await expect(page.locator("#anstruther_div")).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.goBack();
  await expect(page.locator("#directoryMap")).toBeVisible();
  await expect(page.locator("#directoryCount")).toHaveText("2 active");
  await page.locator('[data-view="grid"]').click();
  await expect(page.locator("#resultsDiv")).toContainText("On Wishlist");
});

test("a failed wishlist leaves other filters and shared-location clusters usable", async ({
  page,
}) => {
  await visit(page, true, true);
  await expect(page.locator("#directoryNotice")).toContainText(
    "Wishlist unavailable",
  );
  await expect(page.locator("#dir-wish")).toHaveCount(0);
  await page.locator('[data-view="map"]').click();
  await expect(page.locator("#resultsDiv")).toContainText("14 of 15");
  await expect(
    page.locator("#directoryMap .marker-cluster").first(),
  ).toBeVisible();
  await page.locator('[data-view="grid"]').click();
  await page.locator("#directoryFilters summary").click();
  await page.locator("#dir-nine").selectOption("Yes");
  await page.locator("#directoryApply").click();
  await expect(page.locator("#directoryTotal")).toHaveText("1 course");
  await page.getByRole("link", { name: "View Course – Anstruther" }).click();
  await expect(page.locator("#anstruther_div")).toBeVisible();
  await page.goBack();
  await expect(page.locator("#directoryTotal")).toHaveText("1 course");
});

test("type a course name and jump directly to its profile", async ({
  page,
}) => {
  await visit(page, false);
  await page.locator("#courseDirectoryHeader .ts-control").click();
  await page.locator("#courseDirectoryHeader .dropdown-input").fill("Anstr");
  await expect(page.locator(".ts-dropdown .option:visible")).toHaveCount(1);
  await page
    .locator(".ts-dropdown .option")
    .filter({ hasText: "Anstruther" })
    .click();
  await page.locator("#viewCourse").click();
  await expect(page.locator("#anstruther_div")).toBeVisible();
});

test("course name contains combines with Top 100 and survives a map visit", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await visit(page);
  await page.locator('[data-key="top"]').click();
  const panel = page.locator("#directoryFilters summary");
  await panel.click();
  const name = page.getByLabel("Course name contains", { exact: true });
  await name.fill("  CaRn  ");
  await name.press("Enter");
  await expect(page.locator("#directoryCount")).toHaveText("2 active");
  await expect(page.locator("#resultsDiv h3")).toHaveText(
    "Carnoustie - Championship",
  );
  await page.locator('[data-view="map"]').click();
  await page.locator(".directory-pin").click();
  await page
    .getByRole("link", { name: "View Course – Carnoustie - Championship" })
    .click();
  await expect(page.locator("#extra1_div")).toBeVisible();
  await page.goBack();
  await expect(page.locator("#directoryMap")).toBeVisible();
  await expect(name).toHaveValue("CaRn");
  await page.locator('[data-view="grid"]').click();
  await page.locator('[data-key="top"]').click();
  await expect(page.locator("#directoryTotal")).toHaveText("2 courses");
  await panel.click();
  await name.fill("noustie - bud");
  await page.locator("#directoryApply").click();
  await expect(page.locator("#resultsDiv h3")).toHaveText(
    "Carnoustie - Buddon",
  );
  await page
    .getByRole("button", { name: "Remove filter Course name contains" })
    .click();
  await expect(name).toHaveValue("");
  await expect(page.locator("#directoryTotal")).toHaveText("15 courses");
});
