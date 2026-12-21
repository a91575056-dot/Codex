import { test, expect } from "@playwright/test";
test("demo goals show savings progress without editing or extra planning tools", async ({
  page,
}) => {
  await page.goto("/demo/goals");
  await expect(page.locator(".goal-value")).toHaveCSS("display", "flex");
  await expect(
    page.getByRole("heading", { name: "Obiective de economisire" }),
  ).toBeVisible();
  await expect(
    page.getByRole("progressbar", { name: "Progres Fond de urgență · DEMO" }),
  ).toHaveAttribute("aria-valuenow", "55");
  await expect(
    page.getByText("5.500 MDL", { exact: true }).last(),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Creează obiectivul" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Simulează acest obiectiv" }),
  ).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo/goals");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ path: "artifacts/goals-mobile.png", fullPage: true });
});
