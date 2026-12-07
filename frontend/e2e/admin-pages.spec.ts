import { test, expect } from "@playwright/test";
import { dialog, expectToast, openAdmin, uniq } from "./helpers";

test.describe("programs", () => {
  test("create a draft program, publish it, and unpublish it from the list", async ({
    page,
    browser,
  }) => {
    const title = uniq("E2E Program");
    await openAdmin(page, "/admin/programs");
    await page.getByRole("button", { name: "Add program" }).first().click();
    await page.getByLabel("Program title").fill(title);
    await page.getByLabel("Short description").fill("Created by the automated test.");
    await page.getByRole("button", { name: "Save draft" }).click();
    await expectToast(page, /saved|added/i);

    const card = page.getByTestId("program-card").filter({ hasText: title });
    await expect(card).toBeVisible();
    const sw = card.getByRole("switch");
    await expect(sw).toHaveAttribute("aria-checked", "false");

    const anon = await browser.newPage();
    await anon.goto("/programs");
    await expect(anon.getByText(title)).toHaveCount(0);

    await sw.click();
    await expect(sw).toHaveAttribute("aria-checked", "true");
    await anon.reload();
    await expect(anon.getByText(title)).not.toHaveCount(0);

    await page.reload();
    const sw2 = page.getByTestId("program-card").filter({ hasText: title }).getByRole("switch");
    await expect(sw2).toHaveAttribute("aria-checked", "true");
    await sw2.click();
    await expect(sw2).toHaveAttribute("aria-checked", "false");
    await anon.reload();
    await expect(anon.getByText(title)).toHaveCount(0);
    await anon.close();
  });

  test("leaving the editor with unsaved work asks first", async ({ page }) => {
    await openAdmin(page, "/admin/programs");
    await page.getByRole("button", { name: "Add program" }).first().click();
    await page.getByLabel("Program title").fill("Unsaved program");
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.getByText("Leave without saving?")).toBeVisible();
  });
});

test.describe("about page", () => {
  test("headline edits appear on the public About page", async ({ page, browser }) => {
    const headline = uniq("We break barriers");
    await openAdmin(page, "/admin/about");
    const input = page.getByLabel("Headline");
    const original = await input.inputValue();
    await input.fill(headline);
    await page.getByTestId("save-bar").getByRole("button", { name: "Save changes" }).click();
    await expectToast(page, /saved/i);

    const anon = await browser.newPage();
    await anon.goto("/about");
    await expect(anon.getByText(headline).first()).toBeVisible();
    await anon.close();

    await input.fill(original);
    await page.getByTestId("save-bar").getByRole("button", { name: "Save changes" }).click();
    await expectToast(page, /saved/i);
  });

  test("unsaved edits can be discarded", async ({ page }) => {
    await openAdmin(page, "/admin/about");
    const input = page.getByLabel("Headline");
    const original = await input.inputValue();
    await input.fill("Something temporary");
    await page.getByTestId("save-bar").getByRole("button", { name: "Discard" }).click();
    await expect(input).toHaveValue(original);
    await expect(page.getByTestId("save-bar")).toBeHidden();
  });
});

test.describe("gallery", () => {
  test("create an album with a linked photo, then delete it", async ({ page, browser }) => {
    const name = uniq("E2E Album");
    await openAdmin(page, "/admin/gallery");
    await page
      .getByRole("button", { name: /New album|Create your first album/ })
      .first()
      .click();
    await page.getByLabel("Album name").fill(name);
    await page.getByRole("button", { name: "Add by link" }).click();
    await dialog(page).getByLabel("Image link").fill("http://localhost:8099/favicon.png");
    await dialog(page).getByRole("button", { name: "Add photo" }).click();
    await expect(page.getByRole("img", { name: "Photo 1" })).toBeVisible();
    await page.getByRole("button", { name: "Create album" }).click();
    await expectToast(page, /added|saved/i);

    const card = page.getByTestId("album-card").filter({ hasText: name });
    await expect(card).toContainText("1 photo");

    const anon = await browser.newPage();
    await anon.goto("/gallery");
    await expect(anon.getByText(name).first()).toBeVisible();
    await anon.close();

    await card.getByRole("button", { name: /delete/i }).click();
    await dialog(page).getByRole("button", { name: "Delete" }).click();
    await expect(page.getByTestId("album-card").filter({ hasText: name })).toHaveCount(0);
  });
});
