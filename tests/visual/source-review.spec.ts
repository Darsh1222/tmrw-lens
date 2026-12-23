import { expect, test } from "@playwright/test";

test("source highlights and items without coordinates open their details", async ({ page }) => {
  await page.goto("/?tab=sources");
  await page.getByRole("button", { name: "Try the sample week", exact: true }).click();
  const sources = page.getByRole("region", { name: "Sources", exact: true });
  await sources.getByRole("tab", { name: "Testudo screenshot" }).click();
  const highlight = sources.getByRole("button", { name: /Review MATH141 lecture:/ }).first();
  await expect(highlight).toBeVisible();
  await highlight.click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: /MATH141 lecture/ })).toBeVisible();
  await page.keyboard.press("Escape");

  await sources.getByRole("tab", { name: "MATH141 syllabus" }).click();
  await sources.getByRole("button", { name: "2", exact: true }).click();
  const found = sources.getByRole("region", { name: "Items found on this page" });
  await expect(found.getByRole("button", { name: /Problem Set 4/ })).toBeVisible();
  await found.getByRole("button", { name: /Problem Set 4/ }).click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: /Problem Set 4/ })).toBeVisible();
});

test("class details show the recorded source for each derived date and skipped break", async ({ page }) => {
  await page.goto("/?tab=sources");
  await page.getByRole("button", { name: "Try the sample week", exact: true }).click();
  const sources = page.getByRole("region", { name: "Sources", exact: true });
  await sources.getByRole("tab", { name: "Testudo screenshot" }).click();
  await sources.getByRole("button", { name: /Review MATH141 discussion:/ }).first().click();
  const drawer = page.getByRole("dialog");
  await expect(drawer).toContainText("skips Thu Nov 26");
  const proof = drawer.getByRole("region", { name: "Supporting sources" });
  await expect(proof).toContainText("First day of classes");
  await expect(proof).toContainText("Last day of classes");
  const firstDay = proof.locator("figure").filter({ hasText: "First day of classes" });
  await expect(firstDay).toContainText("The highlighted line matches the quote in this PDF's text.");
  await expect(firstDay.getByRole("img")).toHaveAttribute("aria-label", /Classes begin Monday, August 31, 2026/);
  const skipped = proof.locator("figure").filter({ hasText: /class skipped/ });
  await expect(skipped).toContainText(/Thanksgiving break/);
  await expect(skipped).toContainText("The highlighted line matches the quote in this PDF's text.");
  await expect(skipped.getByRole("img")).toBeVisible();
  await expect(skipped).toContainText("MATH141 syllabus");
});
