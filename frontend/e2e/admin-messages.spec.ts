import { test, expect, type Page } from "@playwright/test";
import { dialog, expectToast, openAdmin, trackErrors, uniq } from "./helpers";

async function sendContactForm(page: Page, name: string, message: string) {
  await page.goto("/contact");
  await page.getByLabel("Full name").fill(name);
  await page.getByRole("textbox", { name: "Email", exact: true }).fill("visitor@example.org");
  await page.getByLabel("Phone (optional)").fill("+977 9800000000");
  await page.getByLabel("Your message").fill(message);
  await page.getByRole("button", { name: /Send Message/ }).click();
  await expect(page.getByText(/Thank you for reaching out/)).toBeVisible();
}

test.describe("messages (lead inbox)", () => {
  test("a visitor's message arrives, gets handled, and is resolved", async ({ page, browser }) => {
    const t = trackErrors(page);
    const name = uniq("Visitor");
    const body = `I would like to volunteer at your next event. (${name})`;

    await openAdmin(page, "/admin/messages");
    const badge = page.getByTestId("unread-badge").first();
    const before = Number((await badge.count()) ? await badge.innerText() : 0);

    const visitor = await browser.newPage({ storageState: { cookies: [], origins: [] } });
    await sendContactForm(visitor, name, body);
    await visitor.close();

    // It shows up (Refresh, or the 60s poll) with an unread badge.
    await page
      .getByRole("button", { name: /refresh/i })
      .first()
      .click();
    const row = page.getByTestId("message-row").filter({ hasText: name });
    await expect(row).toBeVisible();
    await expect(row.getByLabel("Unread")).toBeVisible();
    await expect(badge).toHaveText(String(before + 1));

    // Opening it marks it read and shows the full text.
    await row.click();
    await expect(page.getByTestId("message-body")).toContainText(body);
    await expect(badge).toHaveText(before ? String(before) : /.*/);

    // Status + private notes.
    await page
      .getByRole("radiogroup", { name: "Status" })
      .getByRole("radio", { name: /in progress/i })
      .click();
    await expectToast(page, /Marked as in progress/i);
    await page.getByLabel("Private notes").fill("Called back on Monday.");
    await page.getByRole("button", { name: "Save notes" }).click();
    await expectToast(page, /notes/i);

    // Reply: email is not configured in the test stack, so the panel must
    // say so honestly and offer the manual route.
    await page.getByRole("button", { name: "Reply", exact: true }).click();
    await page.getByLabel("Reply message").fill("Thanks! We'll be in touch with dates.");
    await expect(page.getByRole("button", { name: "Send email" })).toBeDisabled();
    await expect(page.getByText(/Email sending isn't set up/)).toBeVisible();
    await page.getByRole("button", { name: /I've replied/ }).click();
    await expectToast(page, "Marked as replied");
    await expect(page.getByText("Thanks! We'll be in touch with dates.")).toBeVisible();

    await page.getByRole("button", { name: "Mark resolved" }).click();
    await expectToast(page, /Marked as resolved/i);

    // Everything above survived a reload.
    await page.reload();
    await page.getByTestId("message-row").filter({ hasText: name }).click();
    await expect(page.getByLabel("Private notes")).toHaveValue("Called back on Monday.");
    await expect(
      page.getByRole("radiogroup", { name: "Status" }).getByRole("radio", { name: /resolved/i }),
    ).toHaveAttribute("aria-checked", "true");

    // Delete.
    await page.getByRole("button", { name: "Delete message" }).click();
    await dialog(page).getByRole("button", { name: "Delete" }).click();
    await expect(page.getByTestId("message-row").filter({ hasText: name })).toHaveCount(0);
    t.assertNone();
  });

  test("search, filters and bulk actions", async ({ page, browser }) => {
    const tag = uniq("Bulk");
    const visitor = await browser.newPage({ storageState: { cookies: [], origins: [] } });
    await sendContactForm(visitor, `${tag} A`, "First bulk test message");
    await visitor.getByRole("button", { name: /Send another message/ }).click();
    await sendContactForm(visitor, `${tag} B`, "Second bulk test message");
    await visitor.close();

    await openAdmin(page, "/admin/messages");
    await page.getByPlaceholder(/Search name, email/).fill(tag);
    await expect(page.getByTestId("message-row")).toHaveCount(2);

    await page.getByRole("radio", { name: /^Unread/ }).click();
    await expect(page.getByTestId("message-row")).toHaveCount(2);

    await page.getByLabel("Select all messages").check();
    const bar = page.getByTestId("bulk-bar");
    await expect(bar).toBeVisible();
    await bar.getByRole("button", { name: "Mark read" }).click();
    await expect(page.getByTestId("message-row")).toHaveCount(0); // no longer unread

    await page.getByRole("radio", { name: /^All/ }).click();
    await expect(page.getByTestId("message-row")).toHaveCount(2);
    await page.getByLabel("Select all messages").check();
    await bar.getByRole("button", { name: "Delete" }).click();
    await dialog(page)
      .getByRole("button", { name: /Delete/ })
      .click();
    await expect(page.getByTestId("message-row")).toHaveCount(0);
  });

  test("CSV export downloads a file", async ({ page }) => {
    await openAdmin(page, "/admin/messages");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page
        .getByRole("button", { name: /export/i })
        .first()
        .click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.csv$/);
  });
});
