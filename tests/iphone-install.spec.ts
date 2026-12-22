import { test, expect, type Locator } from "@playwright/test";
test("PWA advertises standalone installation and demo quick capture cannot save", async ({
  page,
  request,
}) => {
  const manifest = await request.get("/manifest.webmanifest");
  expect(manifest.ok()).toBe(true);
  const value = await manifest.json();
  expect(value.display).toBe("standalone");
  expect(value.start_url).toBe("/?source=homescreen");
  for (const icon of value.icons) {
    expect((await request.get(icon.src)).ok()).toBe(true);
  }
  await page.goto("/install");
  await expect(
    page.getByRole("heading", { name: "FinTrack pe iPhone" }),
  ).toBeVisible();
  await expect(
    page.locator("meta[name=apple-mobile-web-app-capable]"),
  ).toHaveAttribute("content", "yes");
  await page.goto("/quick-expense");
  await expect(
    page.getByRole("button", { name: "Salvează cheltuiala" }),
  ).toBeDisabled();
  await expect(
    page.getByText("Date fictive — nu este contul tău personal"),
  ).toBeVisible();
  await page.goto("/iphone");
  await expect(
    page.getByRole("heading", { name: "iPhone și scurtături" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Conectează telefonul", exact: true }),
  ).toHaveCount(0);
  expect((await request.post("/api/shortcut/options")).status()).toBe(401);
  expect(
    (
      await request.post("/api/shortcut/options", {
        headers: { Authorization: "Bearer ft_sc_" + "a".repeat(64) },
      })
    ).status(),
  ).toBe(503);
});

async function swipe(
  surface: Locator,
  x: number,
  y: number,
  endX: number,
  endY: number,
) {
  await surface.dispatchEvent("touchstart", {
    touches: [{ identifier: 1, clientX: x, clientY: y }],
  });
  await surface.dispatchEvent("touchend", {
    changedTouches: [{ identifier: 1, clientX: endX, clientY: endY }],
  });
}

test("mobile navigation switches tabs, preserves the screen edge and closes the menu", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo");
  const menu = page.locator("#sidebar");
  const dock = page.getByRole("navigation", { name: "Acces rapid" });
  const menuButton = dock.getByRole("button", { name: "Deschide meniul" });
  await swipe(page.locator("main"), 25, 200, 170, 210);
  await expect(menu).not.toBeVisible();
  await menuButton.click();
  await expect(menu).toBeVisible();
  await expect(page.locator(".main-shell")).toHaveAttribute("inert", "");
  await expect(
    menu.getByRole("button", { name: "Închide meniul" }),
  ).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(
    menu.getByRole("button", { name: "Tema dispozitivului" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(menu).not.toBeVisible();
  await expect(menuButton).toBeFocused();
  await menuButton.click();
  await expect
    .poll(async () => {
      const bounds = await menu.boundingBox();
      return bounds ? Math.round(bounds.y + bounds.height) : null;
    })
    .toBe(844);
  const sheet = (await menu.boundingBox())!;
  expect(sheet.x).toBeCloseTo(0, 0);
  expect(sheet.width).toBeCloseTo(390, 0);
  expect(sheet.y + sheet.height).toBeCloseTo(844, 0);
  expect(sheet.height).toBeLessThan(500);
  await expect(menu.getByRole("link", { name: "Setări" })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Tranzacții" })).toHaveCount(0);
  const handle = menu.locator("[data-menu-drag]");
  await swipe(handle, 178, sheet.y + 20, 50, sheet.y + 24);
  await expect(menu).toBeVisible();
  await swipe(handle, 178, sheet.y + 20, 180, sheet.y + 140);
  await expect(menu).not.toBeVisible();
  await dock.dispatchEvent("touchstart", {
    touches: [{ identifier: 1, clientX: 220, clientY: 797 }],
  });
  await dock.dispatchEvent("touchmove", {
    touches: [{ identifier: 1, clientX: 195, clientY: 797 }],
  });
  await expect(dock).toHaveAttribute("data-dock-preview", "1");
  expect(
    await dock.evaluate((el) => el.style.getPropertyValue("--ft-dock-drag")),
  ).toBe("-25px");
  await expect(page).toHaveURL(/\/demo$/);
  await dock.dispatchEvent("touchend", {
    changedTouches: [{ identifier: 1, clientX: 195, clientY: 797 }],
  });
  await expect(dock).not.toHaveAttribute("data-dock-preview", "1");
  await expect(page).toHaveURL(/\/demo$/);
  await swipe(dock, 245, 797, 90, 796);
  await expect(page).toHaveURL(/\/demo\/transactions$/);
  await expect(dock.getByRole("link", { name: "Tranzacții" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await swipe(dock, 230, 797, 122, 490);
  await expect(page).toHaveURL(/\/demo\/transactions$/);
  await swipe(dock, 26, 797, 166, 800);
  await expect(page).toHaveURL(/\/demo\/transactions$/);
  await swipe(dock, 115, 798, 241, 800);
  await expect(page).toHaveURL(/\/demo$/);
  await page.goto("/demo/settings");
  const back = page.getByRole("link", { name: "Înapoi la Panou" });
  await expect(back).toBeVisible();
  await swipe(page.locator(".mobile-bar"), 60, 28, 175, 30);
  await expect(page).toHaveURL(/\/demo$/);
  await expect(dock).toHaveCSS("position", "fixed");
});

test("pull refresh reloads; reselecting Panou returns to the top without a reload", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo");
  let documents = 0;
  page.on("request", (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame())
      documents++;
  });
  const pull = async (amount: number) => {
    const main = page.locator("main");
    await main.dispatchEvent("touchstart", {
      touches: [{ identifier: 1, clientX: 180, clientY: 200 }],
    });
    await main.dispatchEvent("touchmove", {
      cancelable: true,
      touches: [{ identifier: 1, clientX: 180, clientY: 200 + amount }],
    });
  };
  await pull(60);
  await expect(page.getByRole("status")).toContainText("Trage în jos");
  await page.locator("main").dispatchEvent("touchend");
  expect(documents).toBe(0);
  await pull(170);
  await expect(page.getByRole("status")).toContainText("Eliberează");
  await Promise.all([
    page.waitForEvent("load"),
    page.locator("main").dispatchEvent("touchend"),
  ]);
  expect(documents).toBe(1);
  await page.evaluate(() => window.scrollTo(0, 250));
  await page
    .getByRole("navigation", { name: "Acces rapid" })
    .getByRole("link", { name: "Panou", exact: true })
    .click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  expect(documents).toBe(1);
});

test("mobile header stays below the safe area and matches the chosen theme", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setSafeAreaInsetsOverride", {
    insets: { top: 59 },
  });
  await page.goto("/demo");
  const header = page.locator(".mobile-bar");
  const mark = header.getByRole("link", { name: "FinTrack" });
  const menu = header.getByRole("button", { name: "Deschide meniul" });
  await expect(header).toHaveCSS("padding-top", "79px");
  await expect
    .poll(async () => (await mark.boundingBox())?.y ?? 0)
    .toBeGreaterThanOrEqual(79);
  await expect
    .poll(async () => (await menu.boundingBox())?.y ?? 0)
    .toBeGreaterThanOrEqual(79);

  await menu.click();
  const drawer = page.getByRole("dialog", { name: "Meniul FinTrack" });
  for (const [name, color, rgb] of [
    ["Temă întunecată", "#1a1e30", "rgb(26, 30, 48)"],
    ["Temă luminoasă", "#fff", "rgb(255, 255, 255)"],
  ]) {
    await drawer.getByRole("button", { name, exact: true }).click();
    await expect(header).toHaveCSS("background-color", rgb);
    const chromeColors = page.locator('meta[name="theme-color"]');
    await expect(chromeColors).toHaveCount(2);
    await expect(chromeColors.first()).toHaveAttribute("content", color);
    await expect(chromeColors.last()).toHaveAttribute("content", color);
  }
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
});
