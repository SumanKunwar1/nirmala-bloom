import { test, expect } from "@playwright/test";
import { dialog, expectToast, openAdmin, uniq } from "./helpers";

test.describe("settings", () => {
  test("SEO title is applied to the public home page", async ({ page, browser }) => {
    const seo = uniq("E2E Site Title");
    await openAdmin(page, "/admin/settings");
    await page.getByRole("tab", { name: /Search/ }).click();
    const input = page.getByLabel("Page title");
    const original = await input.inputValue();
    await input.fill(seo);
    await page.getByTestId("save-bar").getByRole("button", { name: "Save changes" }).click();
    await expectToast(page, /saved/i);

    const anon = await browser.newPage();
    await anon.goto("/");
    await expect(anon).toHaveTitle(seo);
    await anon.close();

    await input.fill(original);
    await page.getByTestId("save-bar").getByRole("button", { name: "Save changes" }).click();
    await expectToast(page, /saved/i);
  });

  test("team access: add an editor who can then sign in", async ({ page, browser }) => {
    const email = `editor-${Date.now().toString(36)}@example.org`;
    await openAdmin(page, "/admin/settings?tab=team");
    await page.getByRole("button", { name: "Add person" }).click();
    const d = dialog(page);
    await d.getByLabel("Full name").fill("E2E Editor");
    await d.getByLabel("Email").fill(email);
    await d.getByLabel("Temporary password").fill("Editor-Passw0rd!");
    await d.getByRole("button", { name: "Add person" }).click();
    await expect(d).toBeHidden();
    await expect(page.getByText(email)).toBeVisible();

    const editor = await browser.newPage({ storageState: { cookies: [], origins: [] } });
    await editor.goto("/admin/login");
    await editor.getByLabel("Email address").fill(email);
    await editor.getByLabel("Password", { exact: true }).fill("Editor-Passw0rd!");
    await editor.getByRole("button", { name: "Sign in" }).click();
    await expect(editor).toHaveURL(/\/admin\/?$/);
    await editor.close();
  });

  test("change password validates and reports clearly", async ({ page }) => {
    await openAdmin(page, "/admin/settings?tab=account");
    await page.getByLabel(/current password/i).fill("wrong-current-password");
    await page.getByLabel("New password", { exact: true }).fill("Another-Passw0rd!");
    await page.getByLabel("Type the new password again").fill("Another-Passw0rd!");
    await page.getByRole("button", { name: /change password|update password/i }).click();
    await expectToast(page, /current password|incorrect/i, "error");
    // Still signed in (a wrong current password must not log you out).
    await expect(page.getByRole("button", { name: "Sign out" }).first()).toBeAttached();
  });
});
