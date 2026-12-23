import { expect, test } from "@playwright/test";

test("create -> publish -> share -> brew -> remix flow", async ({ page }) => {
  const suffix = Date.now();
  const recipeTitle = `Playwright Brew ${suffix}`;
  const recipeSlug = `playwright-brew-${suffix}`;

  await page.goto("/studio/new");
  await expect(page.getByTestId("recipe-title-input")).toBeVisible();

  await page.getByTestId("recipe-title-input").fill(recipeTitle);
  await page.getByTestId("recipe-slug-input").fill(recipeSlug);
  await page.getByTestId("add-step-pour").click();

  await page.getByTestId("save-draft-button").click();
  await expect(page.getByTestId("editor-message")).toContainText("Recipe saved.");

  await page.getByTestId("publish-share-button").click();
  await expect(page.getByTestId("editor-message")).toContainText("Published");

  const shareUrl = (await page.getByTestId("editor-share-url").textContent())?.trim();
  expect(shareUrl).toBeTruthy();
  expect(shareUrl).toContain("/share/");

  await page.goto(shareUrl!);
  await expect(page.getByRole("heading", { name: "Shared Brew Card" })).toBeVisible();

  await page.getByRole("link", { name: "Start Brew" }).click();
  await expect(page.getByRole("heading", { name: "Guided Brew Session" })).toBeVisible();

  await page.goto(shareUrl!);
  await page.getByTestId("share-remix-button").click();
  await expect(page).toHaveURL(/\/studio\/.+\/edit/);
  await expect(page.getByTestId("recipe-title-input")).toHaveValue(/Remix/);
});

test("seed recipe share pages stay accessible", async ({ page }) => {
  await page.goto("/share/seed-chemex");

  await expect(page.getByRole("heading", { name: "Shared Brew Card" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Chemex" })).toBeVisible();
  await page.getByRole("link", { name: "Start Brew" }).click();
  await expect(page).toHaveURL(/\/brew\/chemex/);
});

test("new cards save on demand, publish what's on screen, and can be removed", async ({ page }) => {
  page.on("dialog", (dialog) => void dialog.accept());
  const slug = `on-screen-${Date.now()}`;

  await page.goto("/studio/new");
  await expect(page.getByTestId("recipe-title-input")).toBeVisible();
  await page.goto("/studio");
  await expect(page.getByText("No custom cards yet")).toBeVisible();

  await page.goto("/studio/new");
  await page.getByTestId("recipe-title-input").fill("Unsaved Title");
  await page.getByTestId("recipe-slug-input").fill(slug);
  await page.getByTestId("publish-share-button").click();
  await expect(page.getByTestId("editor-message")).toContainText("Published");
  await expect(page).toHaveURL(/\/studio\/.+\/edit/);
  await page.reload();
  await expect(page.getByTestId("recipe-title-input")).toHaveValue("Unsaved Title");

  await page.goto("/studio");
  await page.getByRole("button", { name: "Unpublish" }).click();
  await expect(page.getByText("Draft", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("No custom cards yet")).toBeVisible();
});

test("a quick-logged cup doesn't credit a brewer", async ({ page }) => {
  await page.goto("/collection");
  await page.getByRole("button", { name: "+ Log Cup" }).first().click();
  await page.getByRole("button", { name: "Stamp & Collect Card" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.goto("/log");
  await expect(page.locator("li").filter({ hasText: " cup" })).toHaveCount(1);
  await expect(page.getByRole("link", { name: /Brew Again/ })).toHaveCount(0);
  await expect(page.getByRole("main").getByText("Hario V60")).toHaveCount(0);
});

test("a running brew catches up after a reload and logs only once", async ({ page }) => {
  await page.goto("/brew/chemex");
  const checks = page.locator("ol input[type=checkbox]");
  await expect(checks.first()).toBeVisible();
  for (const check of await checks.all()) await check.check();
  await page.getByRole("button", { name: "Start Brew Flow" }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByText(/Elapsed 0?0:02/)).toBeVisible();

  // Pretend the phone was away for an hour. The page re-saves as it runs, so edit it from a
  // page that doesn't.
  await page.goto("/log");
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((item) => item.startsWith("coffee-brew.session."))!;
    const stored = JSON.parse(localStorage.getItem(key)!);
    stored.storedAt = new Date(Date.now() - 3_600_000).toISOString();
    localStorage.setItem(key, JSON.stringify(stored));
  });
  await page.goto("/brew/chemex");
  await expect(page.getByRole("heading", { name: "Brew Complete" })).toBeVisible();

  await page.getByRole("radio", { name: "4 stars" }).click();
  await page.getByRole("button", { name: "Save to log" }).click();
  await expect(page.getByText(/Card stamped!/)).toBeVisible();
  await page.reload();
  await expect(page.getByText("This brew is in your log.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Save to log" })).toHaveCount(0);
});
