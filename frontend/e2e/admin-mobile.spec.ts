import { test, expect } from "@playwright/test";
import { dialog, openAdmin } from "./helpers";

test.describe("admin on a phone", () => {
  test("menu drawer navigates between pages", async ({ page }) => {
    await openAdmin(page, "/admin");
    await page.getByRole("button", { name: "Open menu" }).click();
    await page
      .getByRole("link", { name: /^Messages/ })
      .last()
      .click();
    await expect(page).toHaveURL(/\/admin\/messages/);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("edit forms fit the screen and can be saved", async ({ page }) => {
    await openAdmin(page, "/admin/stories");
    await page.getByRole("button", { name: "Write a story" }).click();
    const d = dialog(page);
    await expect(d).toBeVisible();
    const box = await d.boundingBox();
    const vw = page.viewportSize()!.width;
    expect(box!.width).toBeLessThanOrEqual(vw + 1);
    await expect(d.getByRole("button", { name: "Save draft" })).toBeInViewport();
    await d.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("no page scrolls sideways", async ({ page }) => {
    for (const path of [
      "/admin",
      "/admin/messages",
      "/admin/home",
      "/admin/stories",
      "/admin/donations",
      "/admin/settings",
    ]) {
      await openAdmin(page, path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      );
      expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(1);
    }
  });
});
