import { test as setup, expect } from "@playwright/test";
import { ADMIN, ADMIN_STATE } from "./helpers";

/** Log in once through the real form and reuse the session in every admin spec. */
setup("sign in as admin", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Email address").fill(ADMIN.email);
  await page.getByLabel("Password", { exact: true }).fill(ADMIN.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/?$/);
  await expect(page.getByRole("button", { name: "Sign out" }).first()).toBeAttached();
  await page.context().storageState({ path: ADMIN_STATE });
});
