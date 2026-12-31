import { test, expect } from "@playwright/test";

const course = {
  id: "anstruther",
  name: "Anstruther",
  region: "fife",
  category: "c",
  image: false,
  recommended: true,
  opens: [
    {
      date: "2027-05-08",
      name: "Ladies Open",
      url: "https://example.org/open/1",
    },
    {
      date: "2027-05-16",
      name: "Gents Open",
      url: "https://example.org/open/2",
    },
  ],
};

async function setup(page, signedIn) {
  let saved = false;
  await page.route("**/api/getLoggedInUser.php*", (route) =>
    route.fulfill({ json: signedIn ? { username: "Tester" } : {} }),
  );
  await page.route("**/api/getCourses.php*", (route) =>
    route.fulfill({
      json: {
        anstruther: {
          ...course,
          description: "Course description. ".repeat(300),
          opens: 0,
          loggedIn: Number(signedIn),
          image: "No",
        },
      },
    }),
  );
  await page.route("**/api/wishlist.php*", async (route) => {
    const req = route.request();
    if (!signedIn) return route.fulfill({ status: 401, json: {} });
    if (req.method() === "POST") {
      const data = new URLSearchParams(req.postData());
      expect(data.get("courseid")).toBe(course.id);
      expect(data.has("userid")).toBe(false);
      expect(req.headers()["x-wishlist-token"]).toBe("test-token");
      saved = data.get("action") === "save";
      return route.fulfill({ json: { saved } });
    }
    const id = new URL(req.url()).searchParams.get("courseid");
    return route.fulfill({
      json: {
        token: "test-token",
        ...(id ? { saved } : { courses: saved ? [course] : [] }),
      },
    });
  });
}

test("save a course, inspect its opens, remove it and undo", async ({
  page,
}) => {
  await setup(page, true);
  await page.goto("/viewCourse/anstruther");
  await page.getByRole("button", { name: "Add to Wishlist" }).click();
  await expect(page.locator("#wishlistToggle")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByText("View wishlist", { exact: true }).click();
  await expect(page.getByText(/8 May 2027 · Ladies Open/)).toBeVisible();
  await page.getByText("1 more open").click();
  await expect(page.getByText(/16 May 2027 · Gents Open/)).toBeVisible();
  await page
    .getByRole("button", { name: "Remove Anstruther from wishlist" })
    .click();
  await expect(page.getByText("Where would you love to play?")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("link", { name: "View Course – Anstruther" }).click();
  await page.getByRole("button", { name: "On Wishlist" }).click();
  await expect(
    page.getByRole("button", { name: "Add to Wishlist" }),
  ).toBeVisible();
});

test("a guest sees no save control and gets a login prompt on the wishlist page", async ({
  page,
}) => {
  await setup(page, false);
  await page.goto("/viewCourse/anstruther");
  await expect(page.getByText("Nearby Courses", { exact: true })).toBeVisible();
  await expect(page.locator("#wishlistToggle")).toHaveCount(0);
  await page.goto("/wishlist");
  await expect(
    page.getByText("Log in to see your saved courses."),
  ).toBeVisible();
  await expect(page.locator("#wishlistLi")).toBeHidden();
});

test("opens link to distinct competitions and View Course restores the list on Back", async ({
  page,
}) => {
  await setup(page, true);
  await page.setViewportSize({ width: 390, height: 580 });
  await page.goto("/viewCourse/anstruther");
  await page.getByRole("button", { name: "Add to Wishlist" }).click();
  await page.getByText("View wishlist", { exact: true }).click();
  await page.getByText("1 more open").click();
  for (const open of course.opens) {
    const link = page.getByRole("link", { name: new RegExp(open.name) });
    await expect(link).toHaveAttribute("href", open.url);
    await expect(link).toHaveAttribute("target", "_blank");
  }
  const view = page.getByRole("link", { name: "View Course – Anstruther" });
  await view.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => window.scrollY);
  expect(y).toBeGreaterThan(0);
  await view.click();
  await expect(page.getByRole("button", { name: "On Wishlist" })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.goBack();
  await expect(page.getByRole("link", { name: /Gents Open/ })).toBeVisible();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(y);
});
