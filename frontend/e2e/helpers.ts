import { expect, type Page } from "@playwright/test";

/** Must match e2e/stack.mjs. */
export const ADMIN = { email: "e2e-admin@example.org", password: "E2e-Passw0rd!" };
export const API = "http://localhost:5099/api/v1";
export const ADMIN_STATE = "e2e/.auth/admin.json";

/** Unique-ish suffix so tests never collide with seed data or each other. */
export const uniq = (prefix: string) => `${prefix} ${Date.now().toString(36)}`;

/** Fail the test on any uncaught page error. Call at the start of a test. */
export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return {
    errors,
    assertNone: () => expect(errors, "uncaught page errors").toEqual([]),
  };
}

/** Open an admin page and wait for the shell + content to finish loading. */
export async function openAdmin(page: Page, path: string) {
  await page.goto(path);
  // The page heading renders only once sign-in is confirmed and content has loaded.
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("Loading your content…")).toHaveCount(0);
}

export const dialog = (page: Page) => page.getByRole("dialog").last();

export async function expectToast(
  page: Page,
  text: RegExp | string,
  tone: "success" | "error" | "info" = "success",
) {
  await expect(page.getByTestId(`toast-${tone}`).filter({ hasText: text }).first()).toBeVisible();
}

/** Raw API call as the admin (for set-up / verification, not for the UI under test). */
export async function apiToken(): Promise<string> {
  const res = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(ADMIN),
  });
  const json = await res.json();
  return json.data?.token ?? json.token;
}
