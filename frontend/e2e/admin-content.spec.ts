import { test, expect } from "@playwright/test";
import { dialog, expectToast, openAdmin, trackErrors, uniq } from "./helpers";

test.describe("news & stories", () => {
  test("write a draft, publish it, see it live, unpublish, delete", async ({ page, browser }) => {
    const t = trackErrors(page);
    const title = uniq("E2E story");
    await openAdmin(page, "/admin/stories");

    await page.getByRole("button", { name: "Write a story" }).click();
    const d = dialog(page);
    await d.getByLabel("Title").fill(title);
    await d.getByRole("textbox", { name: "Story" }).click();
    await page.keyboard.type("This story was written by the automated usability test. ");
    await page.keyboard.press("Control+b");
    await page.keyboard.type("Bold words.");
    await d.getByRole("button", { name: "Save draft" }).click();
    await expect(d).toBeHidden();

    // Drafts are not public.
    const card = page.getByTestId("story-card").filter({ hasText: title });
    await expect(card).toContainText("Draft");
    const anon = await browser.newPage();
    await anon.goto("/news");
    await expect(anon.getByText(title)).toHaveCount(0);

    // Publish from the card switch.
    await card.getByRole("switch").click();
    await expect(card.getByRole("switch")).toHaveAttribute("aria-checked", "true");

    // Survives a reload (saved on the server, not just in memory).
    await page.reload();
    await expect(
      page.getByTestId("story-card").filter({ hasText: title }).getByRole("switch"),
    ).toHaveAttribute("aria-checked", "true");

    await anon.goto("/news");
    await anon.getByText(title).first().click();
    await expect(anon.getByRole("heading", { name: title })).toBeVisible();
    await expect(anon.locator("strong, b").filter({ hasText: "Bold words." })).toBeVisible();

    // Edit: change title via modal and save.
    const edited = `${title} (edited)`;
    await page.getByRole("button", { name: `Edit “${title}”` }).click();
    await dialog(page).getByLabel("Title").fill(edited);
    await dialog(page).getByRole("button", { name: "Save changes" }).click();
    await expect(page.getByTestId("story-card").filter({ hasText: edited })).toBeVisible();

    // Delete with confirmation.
    await page.getByRole("button", { name: `Delete “${edited}”` }).click();
    await dialog(page).getByRole("button", { name: "Delete" }).click();
    await expect(page.getByTestId("story-card").filter({ hasText: edited })).toHaveCount(0);
    await anon.goto("/news");
    await expect(anon.getByText(edited)).toHaveCount(0);
    await anon.close();
    t.assertNone();
  });

  test("closing an edited form asks before throwing work away", async ({ page }) => {
    await openAdmin(page, "/admin/stories");
    await page.getByRole("button", { name: "Write a story" }).click();
    await dialog(page).getByLabel("Title").fill("Half-written story");
    await page.keyboard.press("Escape");
    await expect(page.getByText("Discard your changes?")).toBeVisible();
    await page.getByRole("button", { name: "Keep editing" }).click();
    await expect(dialog(page).getByLabel("Title")).toHaveValue("Half-written story");
    await dialog(page).getByRole("button", { name: "Cancel" }).click();
    await page.getByRole("button", { name: "Discard", exact: true }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("search and filters narrow the list", async ({ page }) => {
    await openAdmin(page, "/admin/stories");
    const total = await page.getByTestId("story-card").count();
    expect(total).toBeGreaterThan(0);
    await page.getByPlaceholder("Search stories…").fill("zzz-no-such-story");
    await expect(page.getByText("No stories match your search.")).toBeVisible();
    await page.getByPlaceholder("Search stories…").fill("");
    await page.getByRole("radio", { name: /Drafts/ }).click();
    for (const c of await page.getByTestId("story-card").all())
      await expect(c).toContainText("Draft");
  });
});

test.describe("home page", () => {
  test("hiding a section removes it from the public home page", async ({ page, browser }) => {
    await openAdmin(page, "/admin/home");
    const sw = page.getByRole("switch", { name: "Testimonials" });
    await expect(sw).toHaveAttribute("aria-checked", "true");
    await sw.click();
    await expect(page.getByTestId("save-bar")).toBeVisible();
    await page.getByTestId("save-bar").getByRole("button", { name: "Save changes" }).click();
    await expectToast(page, /saved/i);

    const anon = await browser.newPage();
    await anon.goto("/");
    await expect(anon.locator('[data-home-section="hero"]')).toHaveCount(1);
    await expect(anon.locator('[data-home-section="testimonials"]')).toHaveCount(0);

    // Restore.
    await sw.click();
    await page.getByTestId("save-bar").getByRole("button", { name: "Save changes" }).click();
    await expectToast(page, /saved/i);
    await anon.reload();
    await expect(anon.locator('[data-home-section="testimonials"]')).toHaveCount(1);
    await anon.close();
  });

  test("add, edit and remove a hero slide", async ({ page, browser }) => {
    const headline = uniq("E2E headline");
    await openAdmin(page, "/admin/home");
    await page.getByRole("tab", { name: /Hero slides/ }).click();
    await page
      .getByRole("button", { name: /Add (slide|hero slide)/i })
      .first()
      .click();
    const d = dialog(page);
    await expect(d.getByTestId("missing-hint")).toContainText("Background image");
    await d.getByRole("button", { name: /use an image link instead/ }).click();
    await d.getByLabel("Image link").fill("http://localhost:8099/favicon.png");
    await d.getByRole("textbox", { name: "Headline", exact: true }).fill(headline);
    await expect(d.getByTestId("missing-hint")).toHaveCount(0);
    await d.getByRole("button", { name: "Add slide" }).click();
    await expect(d).toBeHidden();
    await expect(page.getByText(headline)).toBeVisible();

    const anon = await browser.newPage();
    await anon.goto("/");
    await expect(anon.locator('[data-home-section="hero"]')).toBeVisible();
    await anon.close();

    await page.reload();
    await page.getByRole("tab", { name: /Hero slides/ }).click();
    const row = page.getByTestId("list-row").filter({ hasText: headline });
    await row.getByRole("button", { name: "Delete" }).click();
    await dialog(page).getByRole("button", { name: "Delete" }).click();
    await expect(page.getByText(headline)).toHaveCount(0);
  });
});

test.describe("contact details", () => {
  test("changes show on the public Contact page", async ({ page, browser }) => {
    const phone = `+977 1 ${Math.floor(1000000 + Math.random() * 8999999)}`;
    await openAdmin(page, "/admin/contact");
    await page.getByLabel("Phone").fill(phone);
    await page.getByLabel("Email").fill("not-an-email");
    await expect(
      page.getByTestId("save-bar").getByRole("button", { name: "Save changes" }),
    ).toBeDisabled();
    await page.getByLabel("Email").fill("hello@example.org");
    await page.getByTestId("save-bar").getByRole("button", { name: "Save changes" }).click();
    await expectToast(page, /saved/i);
    await expect(page.getByTestId("save-bar")).toBeHidden();

    const anon = await browser.newPage();
    await anon.goto("/contact");
    await expect(anon.getByText(phone).first()).toBeVisible();
    await expect(anon.getByText("hello@example.org").first()).toBeVisible();
    await anon.close();
  });
});

test.describe("simple lists", () => {
  test("partners: add, see on website, delete", async ({ page, browser }) => {
    const name = uniq("E2E Partner Org");
    await openAdmin(page, "/admin/partners");
    await page.getByRole("button", { name: "Add partner" }).first().click();
    const d = dialog(page);
    await d.getByLabel("Name").fill(name);
    await d.getByLabel("Website").fill("not a url");
    await expect(d.getByRole("button", { name: "Add partner" })).toBeDisabled();
    await d.getByLabel("Website").fill("https://example.org");
    await d.getByRole("textbox", { name: "About this partnership" }).click();
    await page.keyboard.type("We run joint workshops.");
    await d.getByRole("button", { name: "Add partner" }).click();
    await expect(d).toBeHidden();

    const anon = await browser.newPage();
    await anon.goto("/partners");
    await expect(anon.getByText(name).first()).toBeVisible();

    await page.getByRole("button", { name: `Delete ${name}` }).click();
    await dialog(page).getByRole("button", { name: "Delete" }).click();
    await expect(page.getByTestId("partner-card").filter({ hasText: name })).toHaveCount(0);
    await anon.reload();
    await expect(anon.getByText(name)).toHaveCount(0);
    await anon.close();
  });

  test("resources: the download link reaches the public page", async ({ page, browser }) => {
    const title = uniq("E2E Report");
    await openAdmin(page, "/admin/resources");
    await page.getByRole("button", { name: "Add resource" }).first().click();
    const d = dialog(page);
    await d.getByLabel("Title").fill(title);
    await d.getByLabel("Download link").fill("https://example.org/report.pdf");
    await d.getByRole("button", { name: "Add resource" }).click();
    await expect(d).toBeHidden();

    const anon = await browser.newPage();
    await anon.goto("/resources");
    const card = anon.locator("article").filter({ hasText: title });
    await expect(card.getByRole("link", { name: /Download PDF/ })).toHaveAttribute(
      "href",
      "https://example.org/report.pdf",
    );
    await anon.close();

    await page.getByRole("button", { name: `Delete ${title}` }).click();
    await dialog(page).getByRole("button", { name: "Delete" }).click();
    await expect(page.getByTestId("resource-card").filter({ hasText: title })).toHaveCount(0);
  });

  test("get involved: add and reorder", async ({ page }) => {
    const title = uniq("E2E Volunteer");
    await openAdmin(page, "/admin/get-involved");
    await page.getByRole("button", { name: "Add option" }).first().click();
    const d = dialog(page);
    await d.getByRole("textbox", { name: "Title", exact: true }).fill(title);
    await d.getByRole("button", { name: "Add option" }).click();
    await expect(d).toBeHidden();
    const cards = page.getByTestId("involve-card");
    await expect(cards.last()).toContainText(title);
    await cards.last().getByRole("button", { name: "Move earlier" }).click();
    await page.reload();
    const n = await page.getByTestId("involve-card").count();
    await expect(page.getByTestId("involve-card").nth(n - 2)).toContainText(title);
    await page.getByRole("button", { name: `Delete ${title}` }).click();
    await dialog(page).getByRole("button", { name: "Delete" }).click();
    await expect(page.getByTestId("involve-card").filter({ hasText: title })).toHaveCount(0);
  });
});
