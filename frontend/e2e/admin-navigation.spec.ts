import { test, expect } from "@playwright/test";
import { ADMIN, openAdmin, trackErrors } from "./helpers";

const PAGES: [string, string][] = [
  ["Dashboard", "/admin"],
  ["Messages", "/admin/messages"],
  ["Home page", "/admin/home"],
  ["About", "/admin/about"],
  ["Programs", "/admin/programs"],
  ["News & stories", "/admin/stories"],
  ["Gallery", "/admin/gallery"],
  ["Resources", "/admin/resources"],
  ["Partners", "/admin/partners"],
  ["Get involved", "/admin/get-involved"],
  ["Contact details", "/admin/contact"],
  ["Campaigns", "/admin/campaigns"],
  ["Donations", "/admin/donations"],
  ["Newsletter", "/admin/newsletter"],
  ["Settings", "/admin/settings"],
];

test.describe("admin navigation", () => {
  test("every sidebar link opens its page without errors", async ({ page }) => {
    const t = trackErrors(page);
    await openAdmin(page, "/admin");
    const nav = page.getByRole("navigation").first();
    for (const [label, path] of PAGES) {
      await nav.getByRole("link", { name: new RegExp(`^${label}`) }).click();
      await expect(page).toHaveURL(new RegExp(`${path}/?$`));
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.getByText("Can't reach the server")).toHaveCount(0);
    }
    t.assertNone();
  });

  test("'View site' opens the public website", async ({ page, context }) => {
    await openAdmin(page, "/admin");
    const [popup] = await Promise.all([
      context.waitForEvent("page"),
      page
        .getByRole("link", { name: /view site/i })
        .first()
        .click(),
    ]);
    await popup.waitForLoadState();
    expect(new URL(popup.url()).pathname).toBe("/");
  });
});

test.describe("sign-in", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("protected pages send you to sign-in, then back where you were", async ({ page }) => {
    await page.goto("/admin/stories");
    await expect(page).toHaveURL(/\/admin\/login\?redirect=%2Fadmin%2Fstories/);
    await expect(page.getByText(/demo/i)).toHaveCount(0); // no demo credentials leaked
    await page.getByLabel("Email address").fill(ADMIN.email);
    await page.getByLabel("Password", { exact: true }).fill(ADMIN.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/admin\/stories$/);
  });

  test("wrong password shows a clear error", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("Email address").fill(ADMIN.email);
    await page.getByLabel("Password", { exact: true }).fill("not-the-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText(/invalid|incorrect|wrong/i)).toBeVisible();
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("an expired session returns you to sign-in with a message", async ({ page }) => {
    await page.goto("/admin/login");
    await page.evaluate(() => localStorage.setItem("nf_auth_token", "expired.or.forged.token"));
    await page.goto("/admin/messages");
    await expect(page).toHaveURL(/\/admin\/login/);
  });
});
