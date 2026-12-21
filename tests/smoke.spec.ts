import { test, expect } from "@playwright/test";
test("dashboard, all navigation destinations and demo export", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Bună, Alex" })).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Bilanț financiar" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Flux de numerar", exact: true }),
  ).toHaveCount(0);
  const sections = [
    ["Tranzacții", "/transactions"],
    ["Bugete", "/budgets"],
    ["Economii", "/goals"],
    ["Setări", "/settings"],
  ];
  for (const [label, url] of sections) {
    await page
      .getByRole("navigation", { name: "Navigare principală" })
      .getByRole("link", { name: label, exact: true })
      .click();
    await expect(page).toHaveURL(url);
    await expect(
      page.getByRole("heading", {
        name: label === "Economii" ? "Obiective de economisire" : label,
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Navigare principală" })
        .getByRole("link", { name: label, exact: true }),
    ).toHaveAttribute("aria-current", "page");
  }
  await page.goto("/reports");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descarcă raportul demo" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("fintrack-demo-noiembrie-2026.csv");
  const stream = await download.createReadStream();
  let contents = "";
  for await (const chunk of stream!) contents += chunk.toString();
  expect(contents).toContain("DEMO — Date fictive");
  expect(contents).toContain("10500");
  await page.goto("/ruta-inexistenta");
  await expect(
    page.getByRole("heading", { name: "Pagina nu a fost găsită" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});
test("mobile menu navigates and pages fit the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page
    .locator(".mobile-bar")
    .getByRole("button", { name: "Deschide meniul" })
    .click();
  await page
    .getByRole("navigation", { name: "Navigare principală" })
    .getByRole("link", { name: "Tranzacții", exact: true })
    .click();
  await expect(page).toHaveURL("/transactions");
  await expect(
    page
      .locator(".mobile-bar")
      .getByRole("button", { name: "Deschide meniul" }),
  ).toHaveAttribute("aria-expanded", "false");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.goto("/");
  await page.screenshot({
    path: "artifacts/fintrack-mobile.png",
    fullPage: true,
  });
});
test("desktop dashboard screenshot", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.goto("/");
  await expect(
    page.getByRole("region", { name: "Bilanț financiar" }),
  ).toBeVisible();
  await page.screenshot({
    path: "artifacts/fintrack-dashboard.png",
    fullPage: true,
  });
});

test("new finance modules remain read-only without Supabase configuration", async ({
  page,
}) => {
  for (const [path, title] of [
    ["/transfers", "Transferuri între conturi"],
    ["/recurring", "Venituri și plăți recurente"],
    ["/import", "Importă tranzacții CSV"],
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole("heading", { name: title, exact: true }),
    ).toBeVisible();
    await expect(page.getByText("DEMO", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("button", {
        name: /Înregistrează transferul|Creează regula|Confirmă importul/,
      }),
    ).toHaveCount(0);
  }
});

test("mobile overview keeps the balance and budget navigation within reach", async ({
  page,
}) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/demo");
    const overview = page.getByRole("region", { name: "Bilanț financiar" });
    await expect(
      overview.getByText("Sold total", { exact: true }),
    ).toBeVisible();
    await expect(
      overview.getByRole("heading", { name: "Luna aceasta" }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  const budgetTab = page
    .getByRole("navigation", { name: "Acces rapid" })
    .getByRole("link", { name: "Bugete", exact: true });
  await budgetTab.click();
  await expect(page).toHaveURL("/demo/budgets");
  await expect(budgetTab).toHaveAttribute("aria-current", "page");
});

test("FinTrack 2027 shared layout fits key routes in both themes", async ({
  page,
}) => {
  await page.goto("/demo");
  for (const theme of ["light", "dark"]) {
    await page.evaluate(
      (value) => localStorage.setItem("fintrack.theme", value),
      theme,
    );
    for (const width of [320, 430, 1280]) {
      await page.setViewportSize({ width, height: 850 });
      for (const route of [
        "/demo",
        "/demo/transactions",
        "/demo/budgets",
        "/demo/goals",
        "/demo/investments",
        "/demo/reports",
        "/demo/settings",
      ]) {
        await page.goto(route);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await expect(page.locator("main h1")).toBeVisible();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
          `${theme} ${width} ${route}`,
        ).toBeLessThanOrEqual(width);
      }
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo/goals");
  const savings = page.getByRole("region", { name: "Economii pe monede" });
  await expect(savings.getByText("Economii dedicate MDL")).toBeVisible();
  await expect(savings.getByText("Economii dedicate EUR")).toBeVisible();
});

test("the redesigned navigation reaches the interior screens on a phone", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo");
  const tabs = page.getByRole("navigation", { name: "Acces rapid" });
  await tabs.getByRole("link", { name: "Economii", exact: true }).click();
  await expect(page).toHaveURL("/demo/goals");
  await expect(
    page.getByRole("region", { name: "Economii pe monede" }),
  ).toBeVisible();
  await expect(
    tabs.getByRole("link", { name: "Economii", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.goto("/demo/analytics");
  const insights = page.getByRole("navigation", {
    name: "Perspective financiare",
  });
  await insights.getByRole("link", { name: "Rapoarte", exact: true }).click();
  await expect(page).toHaveURL("/demo/reports");
  await expect(
    page.getByRole("region", { name: "Raport demonstrativ" }),
  ).toBeVisible();
  await page
    .locator(".mobile-bar")
    .getByRole("button", { name: "Deschide meniul" })
    .click();
  await expect(
    page.locator("#sidebar").getByText("Aspect", { exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#sidebar")).not.toBeVisible();
  const extra = [
    "/debts",
    "/recurring",
    "/transfers",
    "/import",
    "/iphone",
    "/quick-expense",
    "/demo/decision-lab",
  ];
  await page.setViewportSize({ width: 320, height: 760 });
  for (const route of extra) {
    await page.goto(route);
    await expect(page.locator("main h1")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      route,
    ).toBeLessThanOrEqual(320);
  }
});

test("the floating mobile dock follows the current section and keeps all tap targets", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 760 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/demo");
  const dock = page.getByRole("navigation", { name: "Acces rapid" });
  await expect(dock).toHaveAttribute("data-active-tab", "0");
  const bounds = await dock.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThan(0);
  expect(bounds!.y + bounds!.height).toBeLessThan(760);
  expect(
    await dock.evaluate(
      (el) => getComputedStyle(el, "::before").transitionDuration,
    ),
  ).toBe("0s");
  for (const [name, index, path] of [
    ["Tranzacții", "1", "/demo/transactions"],
    ["Bugete", "2", "/demo/budgets"],
    ["Economii", "3", "/demo/goals"],
  ]) {
    const tab = dock.getByRole("link", { name, exact: true });
    const target = await tab.boundingBox();
    expect(target!.height).toBeGreaterThanOrEqual(44);
    expect(target!.width).toBeGreaterThanOrEqual(44);
    await tab.click();
    await expect(page).toHaveURL(path);
    await expect(tab).toHaveAttribute("aria-current", "page");
    await expect(dock).toHaveAttribute("data-active-tab", index);
  }
  await dock.getByRole("button", { name: "Deschide meniul" }).click();
  await expect(page.locator("#sidebar")).toBeVisible();
  await expect(page.locator(".ft-mobile-dock")).toHaveAttribute(
    "data-active-tab",
    "4",
  );
  await page.keyboard.press("Escape");
  await expect(dock).toHaveAttribute("data-active-tab", "3");
});

test("daily layout exposes only core money actions and uses the installed app mark", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo");
  await expect(page.locator(".mobile-bar img")).toHaveAttribute(
    "src",
    "/icons/fintrack-orbit-180.png",
  );
  await expect(
    page
      .getByRole("navigation", { name: "Acțiuni rapide pe panou" })
      .getByRole("link", { name: "Analize" }),
  ).toHaveCount(0);
  await page
    .locator(".mobile-bar")
    .getByRole("button", { name: "Deschide meniul" })
    .click();
  const nav = page.getByRole("navigation", { name: "Navigare principală" });
  await expect(nav.getByRole("link")).toHaveCount(6);
  for (const name of [
    "Investiții",
    "Analize",
    "Rapoarte",
    "Laborator de decizii",
    "Import CSV",
  ]) {
    await expect(nav.getByRole("link", { name, exact: true })).toHaveCount(0);
  }
  await page.keyboard.press("Escape");
  await page.goto("/demo/goals");
  await expect(
    page.getByRole("link", { name: /Simulează acest obiectiv/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: "Economii pe monede" }),
  ).toBeVisible();
});
