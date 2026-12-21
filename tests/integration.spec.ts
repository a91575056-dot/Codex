import { test, expect, type Page, type Locator } from "@playwright/test";
const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Chisinau",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
const card = (page: Page, title: string) =>
  page
    .locator("[data-slot=card]")
    .filter({ has: page.getByRole("heading", { name: title, exact: true }) });
const activeComposer = (page: Page) =>
  page.getByRole("dialog", { name: "Adaugă în FinTrack" });
const kindTab = (form: Locator, kind: "income" | "expense" | "transfer") =>
  form.getByRole("button", {
    name: { income: "Venit", expense: "Cheltuială", transfer: "Transfer" }[
      kind
    ],
    exact: true,
  });
async function pickCategory(form: Locator, label: string) {
  const dropdown = form.getByRole("combobox", {
    name: "Categorie",
    exact: true,
  });
  if (await dropdown.count()) await dropdown.selectOption({ label });
  else await form.getByRole("button", { name: label, exact: true }).click();
}
async function draftNote(form: Locator, value: string) {
  const note = form
    .locator(".ft-compose-form:visible")
    .getByLabel("Descriere (opțională)", { exact: true });
  if (!(await note.isVisible()))
    await form
      .getByText(/^Detalii ·/)
      .filter({ visible: true })
      .click();
  await note.fill(value);
}
const saveEntry = (form: Locator) =>
  form.getByRole("button", { name: /^Salvează (cheltuiala|venitul)$/ });
async function swipeDisclosure(surface: Locator, start: number, end: number) {
  await surface.dispatchEvent("touchstart", {
    touches: [{ identifier: 1, clientX: start, clientY: 400 }],
  });
  await surface.dispatchEvent("touchend", {
    changedTouches: [{ identifier: 1, clientX: end, clientY: 403 }],
  });
}
async function login(page: Page, email: string) {
  await page.goto("/auth/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Parolă", { exact: true }).fill("FinTrackFixture2026!");
  await page
    .getByRole("button", { name: "Conectează-te", exact: true })
    .click();
  await expect(page).toHaveURL("/");
  await expect(
    page.getByRole("heading", { name: "Finanțele tale" }),
  ).toBeVisible();
}
test("connected UI: accounts, categories, transactions, budgets, investments, goals, saved plans, reports and user isolation", async ({
  page,
  browser,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await login(page, "a@fintrack.invalid");
  await page.goto("/settings");
  let form = card(page, "Adaugă un cont");
  await form.getByLabel("Numele contului").fill("Numerar test");
  await form.getByLabel("Sold inițial (în moneda contului)").fill("1000");
  await form.getByRole("button", { name: "Adaugă înregistrarea" }).click();
  await expect(
    page.getByRole("heading", { name: "Numerar test", exact: true }),
  ).toBeVisible();
  form = card(page, "Adaugă o categorie");
  await form.getByLabel("Numele categoriei").fill("Educație test");
  await form.getByRole("button", { name: "Adaugă înregistrarea" }).click();
  await expect(
    page.getByRole("heading", { name: "Educație test", exact: true }),
  ).toBeVisible();
  async function transaction(
    description: string,
    type: "income" | "expense",
    amount: string,
    date: string,
  ) {
    await page.goto("/transactions");
    await page
      .getByRole("button", { name: "Adaugă o tranzacție", exact: true })
      .click();
    const f = activeComposer(page);
    await kindTab(f, type).click();
    await draftNote(f, description);
    await f.getByLabel("Sumă (MDL)").filter({ visible: true }).fill(amount);
    await f
      .getByRole("combobox", { name: "Cont", exact: true })
      .selectOption({ label: "Numerar test · MDL" });
    await pickCategory(f, type === "income" ? "Salariu" : "Educație test");
    await f
      .getByLabel("Dată", { exact: true })
      .filter({ visible: true })
      .fill(date);
    await saveEntry(f).click();
    await expect(f.getByRole("status")).toContainText("adăugată");
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("heading", { name: description, exact: true }),
    ).toBeVisible();
  }
  await transaction("Curs de programare", "expense", "100,50", today());
  await transaction("Venit curent", "income", "2000", today());
  const [year, month] = today().split("-").map(Number);
  const historical = new Date(Date.UTC(year, month - 2, 10))
    .toISOString()
    .slice(0, 10);
  await transaction("Venit istoric", "income", "7000", historical);
  await transaction("Cheltuială istorică", "expense", "4000", historical);
  await page.goto("/budgets");
  form = card(page, "Adaugă un buget");
  await form
    .getByLabel("Categorie de cheltuieli")
    .selectOption({ label: "Educație test" });
  await form.getByLabel("Limită lunară (MDL)").fill("80");
  await form.getByRole("button", { name: "Adaugă înregistrarea" }).click();
  await expect(page.getByText("Buget depășit", { exact: true })).toBeVisible();
  await page.goto("/investments");
  form = card(page, "Înregistrează un activ");
  await form
    .getByRole("button", { name: "Adaugă investiție", exact: true })
    .click();
  await form.getByLabel("Numele activului").fill("ETF educație");
  await form.getByLabel("Cantitate", { exact: true }).fill("2,5");
  await form.getByLabel("Cost mediu pe unitate (MDL)").fill("100");
  await form.getByLabel("Preț introdus pe unitate (MDL)").fill("120");
  await form.getByRole("button", { name: "Adaugă înregistrarea" }).click();
  await expect(
    page.getByRole("heading", { name: "ETF educație", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Închide dialogul" })
    .click();
  const position = page.locator(".holding-row").filter({
    has: page.getByRole("heading", { name: "ETF educație", exact: true }),
  });
  await position
    .getByText("Actualizează poziția sau prețul", { exact: true })
    .click();
  await position.getByLabel("Preț introdus pe unitate (MDL)").fill("130");
  await position.getByRole("button", { name: "Salvează modificările" }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Închide dialogul" })
    .click();
  await expect(position.getByText("325 MDL", { exact: true })).toBeVisible();
  await page.goto("/goals");
  form = card(page, "Un obiectiv nou");
  await form.getByLabel("Numele obiectivului").fill("Laptop test");
  await form.getByLabel("Suma țintă (MDL)").fill("3000");
  await form.getByLabel("Termen dorit").fill("2027-12-31");
  await form.getByRole("button", { name: "Creează obiectivul" }).click();
  await expect(
    page.getByRole("heading", { name: "Laptop test", exact: true }),
  ).toBeVisible();
  const goal = card(page, "Laptop test");
  await goal.getByText("Adaugă o contribuție", { exact: true }).click();
  await goal.getByLabel("Contribuție (MDL)").fill("500");
  await goal.getByRole("button", { name: "Înregistrează contribuția" }).click();
  await expect(
    goal.getByText("500 MDL", { exact: true }).first(),
  ).toBeVisible();
  const nativeGoalId = await goal.getAttribute("data-goal-id");
  await page.goto(`/decision-lab?goal=${nativeGoalId}`);
  await expect(
    page.getByLabel("Economii deja dedicate obiectivului (MDL)"),
  ).toHaveValue("500.00");
  await page.getByLabel("Numele scenariului").fill("Plan laptop");
  await page
    .getByRole("button", { name: "Salvează scenariul pentru obiectiv" })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: "Scenariul a fost salvat" }),
  ).toBeVisible();
  await page.goto("/goals");
  await expect(page.getByText("Plan laptop", { exact: true })).toHaveCount(0);
  await page.goto("/reports");
  await expect(page.getByText("1.899,5 MDL", { exact: true })).toBeVisible();
  const promise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descarcă raportul CSV" }).click();
  const download = await promise;
  const stream = await download.createReadStream();
  let csv = "";
  for await (const c of stream!) csv += c.toString();
  expect(csv).toContain("Curs de programare");
  expect(csv).not.toContain("Venit istoric");
  await page.goto("/");
  await expect(
    page
      .locator(".stat-card")
      .filter({ hasText: "Sold total" })
      .locator(".stat-value"),
  ).toHaveText("5.899,5 MDL");
  await expect(
    page.locator(".fin-overview").getByText("325 MDL", { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "artifacts/connected-dashboard.png",
    fullPage: true,
  });
  const context = await browser.newContext();
  const other = await context.newPage();
  await login(other, "b@fintrack.invalid");
  for (const path of ["/transactions", "/budgets", "/investments", "/goals"]) {
    await other.goto(path);
    await expect(
      other.getByText(
        /Curs de programare|ETF educație|Laptop test|Plan laptop/,
      ),
    ).toHaveCount(0);
  }
  await context.close();
  await page.goto("/investments");
  await position.getByRole("button", { name: "Actualizează poziția" }).click();
  await position.getByText("Șterge înregistrarea", { exact: true }).click();
  await position.getByLabel("Confirm ștergerea").check();
  await position.getByRole("button", { name: "Șterge definitiv" }).click();
  await expect(
    page.getByRole("heading", { name: "ETF educație", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Deconectare", exact: true }).click();
  await expect(page).toHaveURL("/auth/login");
  await page.goto("/reports");
  await expect(page).toHaveURL("/auth/login");
  expect(errors).toEqual([]);
});

test("iPhone quick expense uses a personal profile, records cash/card, retries idempotently and remembers accounts", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page, "b@fintrack.invalid");
  await page.goto("/settings");
  let f = card(page, "Profilul tău");
  await f.getByLabel("Nume afișat").fill("Dionis");
  await f.getByRole("button", { name: "Salvează numele" }).click();
  await expect(f.getByRole("status")).toHaveText(
    "Numele profilului a fost actualizat.",
  );
  f = card(page, "Adaugă un cont");
  await f.getByLabel("Numele contului").fill("Portofel Dionis");
  await f.getByRole("button", { name: "Adaugă înregistrarea" }).click();
  await expect(
    page.getByRole("heading", { name: "Portofel Dionis", exact: true }),
  ).toBeVisible();
  await page.goto("/quick-expense");
  await expect(page.getByText(/Cont personal: Dionis/)).toBeVisible();
  await page.getByRole("button", { name: "Cash", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Din ce cont?" })
    .selectOption({ label: "Portofel Dionis · MDL" });
  await page
    .getByRole("combobox", { name: "Pe ce ai cheltuit?" })
    .selectOption({ label: "Alimente" });
  await page.getByLabel("Suma cheltuită (MDL)").fill("25,50");
  await page.getByLabel("Detalii (opțional)").fill("Cafea rapidă Cash");
  const request = await page.locator("input[name=request_id]").inputValue();
  await page.getByRole("button", { name: "Salvează cheltuiala" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Salvat:" }),
  ).toBeVisible();
  await expect(page.getByLabel("Suma cheltuită (MDL)")).toHaveValue("");
  await page
    .getByRole("combobox", { name: "Pe ce ai cheltuit?" })
    .selectOption({ label: "Alimente" });
  await page.getByLabel("Suma cheltuită (MDL)").fill("25,50");
  await page.getByLabel("Detalii (opțional)").fill("Cafea rapidă Cash");
  await page.locator("input[name=request_id]").evaluate((element, value) => {
    (element as HTMLInputElement).value = value;
  }, request);
  await page.getByRole("button", { name: "Salvează cheltuiala" }).click();
  await expect(
    page.getByRole("button", { name: "Salvează cheltuiala" }),
  ).toBeEnabled();
  await expect(page.getByLabel("Suma cheltuită (MDL)")).toHaveValue("");
  await page.goto("/transactions");
  await expect(
    page.getByRole("heading", { name: "Cafea rapidă Cash", exact: true }),
  ).toHaveCount(1);
  await expect(
    page
      .locator(".ft-ledger-row")
      .filter({ has: page.getByRole("heading", { name: "Cafea rapidă Cash" }) })
      .getByText(/Cash/)
      .first(),
  ).toBeVisible();
  await page.goto("/quick-expense");
  await page.getByRole("button", { name: "Card", exact: true }).click();
  await page
    .getByRole("combobox", { name: "Din ce cont?" })
    .selectOption({ label: "Cont personal · MDL" });
  await page
    .getByRole("combobox", { name: "Pe ce ai cheltuit?" })
    .selectOption({ label: "Alimente" });
  await page.getByLabel("Suma cheltuită (MDL)").fill("10");
  await page.getByLabel("Detalii (opțional)").fill("Plată rapidă Card");
  await page.getByRole("button", { name: "Salvează cheltuiala" }).click();
  await expect(page.getByLabel("Suma cheltuită (MDL)")).toHaveValue("");
  await page.reload();
  await expect(
    page
      .getByRole("combobox", { name: "Din ce cont?" })
      .locator("option:checked"),
  ).toHaveText("Cont personal · MDL");
  await page.getByRole("button", { name: "Cash", exact: true }).click();
  await expect(
    page
      .getByRole("combobox", { name: "Din ce cont?" })
      .locator("option:checked"),
  ).toHaveText("Portofel Dionis · MDL");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "artifacts/iphone-quick-expense.png",
    fullPage: true,
  });
  await page.goto("/reports");
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Descarcă raportul CSV" }).click();
  const file = await downloadPromise;
  const stream = await file.createReadStream();
  let csv = "";
  for await (const chunk of stream!) csv += chunk.toString();
  expect(csv).toContain("Cash");
  expect(csv).toContain("Card");
  expect(csv).not.toContain("Curs de programare");
});

test("signup explains the provider email limit and retains entered values", async ({
  page,
}) => {
  await page.goto("/auth/register");
  await page.getByLabel("Numele tău").fill("Cont test");
  await page
    .getByLabel("Email", { exact: true })
    .fill("rate-limit@fintrack.invalid");
  await page.getByLabel("Parolă", { exact: true }).fill("FixturePassword2026!");
  await page.getByRole("button", { name: "Creează cont", exact: true }).click();
  await expect(page.locator(".form-error[role=alert]")).toContainText(
    "limita de trimitere a emailurilor",
  );
  await expect(page.getByLabel("Numele tău")).toHaveValue("Cont test");
  await expect(page.getByLabel("Email", { exact: true })).toHaveValue(
    "rate-limit@fintrack.invalid",
  );
  await expect(page.getByLabel("Parolă", { exact: true })).toHaveValue(
    "FixturePassword2026!",
  );
});

test("EUR savings use their own currency and stay separate from the MDL ledger", async ({
  page,
}) => {
  await login(page, "b@fintrack.invalid");
  await page.goto("/goals");
  const form = card(page, "Un obiectiv nou");
  await form.getByLabel("Moneda obiectivului").selectOption("EUR");
  await form.getByLabel("Numele obiectivului").fill("Economii euro vacanță");
  await form.getByLabel("Suma țintă (EUR)").fill("2000");
  await form.getByLabel("Termen dorit").fill("2027-12-31");
  await form.getByRole("button", { name: "Creează obiectivul" }).click();
  const goal = card(page, "Economii euro vacanță");
  await expect(goal.getByText("din 2.000 EUR", { exact: true })).toBeVisible();
  await goal.getByText("Adaugă o contribuție", { exact: true }).click();
  await goal.getByLabel("Contribuție (EUR)").fill("125,50");
  await goal.getByRole("button", { name: "Înregistrează contribuția" }).click();
  await expect(goal.locator(".goal-value strong")).toHaveText("125,5 EUR");
  await expect(
    goal.getByRole("link", { name: "Simulează acest obiectiv" }),
  ).toHaveCount(0);
  await expect(page.getByLabel("Economii pe monede")).toContainText(
    "Economii dedicate EUR: 125,5 EUR",
  );
  await expect(page.getByLabel("Economii pe monede")).toContainText(
    "Economii dedicate MDL: 0 MDL",
  );
  await goal.getByText("Editează obiectivul", { exact: true }).click();
  await expect(goal.locator("select[name=currency]")).toHaveCount(0);
  const goalId = await goal.locator("input[name=id]").first().inputValue();
  await page.goto(`/decision-lab?goal=${goalId}`);
  await expect(
    page.getByRole("heading", { name: "Obiectiv în EUR" }),
  ).toBeVisible();
  await page.goto("/reports");
  await expect(page.getByText("125,5 EUR", { exact: true })).toHaveCount(0);
});

test("native iPhone shortcut pairs once, saves without browser cookies, retries safely and can be revoked", async ({
  page,
  request,
  browser,
}) => {
  await login(page, "a@fintrack.invalid");
  await page.goto("/settings");
  const account = card(page, "Adaugă un cont");
  await account.getByLabel("Numele contului").fill("Cash Shortcut");
  await account.getByRole("button", { name: "Adaugă înregistrarea" }).click();
  await expect(
    page.getByRole("heading", { name: "Cash Shortcut", exact: true }),
  ).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/iphone");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.getByLabel("Numele telefonului").fill("iPhone test nativ");
  await page
    .getByLabel("Cont pentru Cash")
    .selectOption({ label: "Cash Shortcut · MDL" });
  await page
    .getByLabel("Cont pentru Card")
    .selectOption({ label: "Cont personal · MDL" });
  await page
    .getByRole("button", { name: "Conectează telefonul", exact: true })
    .click();
  const secretInput = page.getByLabel("Tokenul telefonului", { exact: true });
  await expect(secretInput).toHaveValue(/^ft_sc_[a-f0-9]{64}$/);
  const token = await secretInput.inputValue();
  const headers = { Authorization: "Bearer " + token };
  await page
    .getByRole("button", { name: "Am copiat — ascunde tokenul" })
    .click();
  await expect(secretInput).toHaveCount(0);
  await page.reload();
  await expect(secretInput).toHaveCount(0);
  let response = await request.post("/api/shortcut/options");
  expect(response.status()).toBe(401);
  expect(response.headers()["cache-control"]).toContain("no-store");
  response = await request.post("/api/shortcut/options", { headers });
  expect(response.status()).toBe(200);
  const options = await response.json();
  expect(options.currency).toBe("MDL");
  expect(options.categories.Salariu).toBeUndefined();
  const payload = {
    request_id: "native-expense-0001",
    amount: "37,25",
    payment_method: "cash",
    category_id: options.categories.Alimente,
    description: "Cheltuială Shortcut Cash",
  };
  response = await request.post("/api/shortcut/expenses", {
    headers,
    data: payload,
  });
  expect(response.status()).toBe(201);
  const saved = await response.json();
  expect(saved.amount_minor).toBe(3725);
  expect(saved.replayed).toBe(false);
  response = await request.post("/api/shortcut/expenses", {
    headers,
    data: payload,
  });
  expect(response.status()).toBe(200);
  expect((await response.json()).transaction_id).toBe(saved.transaction_id);
  expect(
    (
      await request.post("/api/shortcut/expenses", {
        headers,
        data: { ...payload, amount: "99" },
      })
    ).status(),
  ).toBe(409);
  expect(
    (
      await request.post("/api/shortcut/expenses", {
        headers,
        data: { ...payload, amount: "1.234" },
      })
    ).status(),
  ).toBe(422);
  expect(
    (
      await request.post("/api/shortcut/expenses", {
        headers,
        data: { ...payload, user_id: "forged" },
      })
    ).status(),
  ).toBe(422);
  expect(
    (
      await request.post("/api/shortcut/expenses", {
        headers: { ...headers, "content-type": "application/json" },
        data: Buffer.from("{"),
      })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post("/api/shortcut/expenses", {
        headers: { ...headers, "content-type": "text/plain" },
        data: "hello",
      })
    ).status(),
  ).toBe(415);
  expect(
    (
      await request.post("/api/shortcut/expenses", {
        headers,
        data: { ...payload, description: "x".repeat(9000) },
      })
    ).status(),
  ).toBe(413);
  expect((await request.get("/api/shortcut/expenses")).status()).toBe(405);
  response = await request.post("/api/shortcut/expenses", {
    headers,
    data: {
      ...payload,
      request_id: "native-expense-0002",
      amount: 10.5,
      payment_method: "card",
      description: "Cheltuială Shortcut Card",
    },
  });
  expect(response.status()).toBe(201);
  await page.goto("/transactions");
  await expect(
    page.getByRole("heading", {
      name: "Cheltuială Shortcut Cash",
      exact: true,
    }),
  ).toHaveCount(1);
  const cash = page.locator(".ft-ledger-row").filter({
    has: page.getByRole("heading", {
      name: "Cheltuială Shortcut Cash",
      exact: true,
    }),
  });
  await expect(cash).toContainText("Cash Shortcut");
  await expect(cash).toContainText("37,25 MDL");
  const otherContext = await browser.newContext();
  const other = await otherContext.newPage();
  await login(other, "b@fintrack.invalid");
  await other.goto("/iphone");
  await expect(
    other.getByRole("heading", { name: "iPhone test nativ", exact: true }),
  ).toHaveCount(0);
  await otherContext.close();
  await page.goto("/iphone");
  const device = card(page, "iPhone test nativ");
  let financeOptions = await (
    await request.post("/api/shortcut/finance-options", { headers })
  ).json();
  expect(financeOptions.income_enabled).toBe(false);
  expect(financeOptions.income_categories).toEqual({});
  const incomePayload = {
    ...payload,
    kind: "income",
    request_id: "native-income-0001",
    amount: "1250,50",
    description: "Salariu din Shortcut",
  };
  expect(
    (
      await request.post("/api/shortcut/transactions", {
        headers,
        data: incomePayload,
      })
    ).status(),
  ).toBe(403);
  await device
    .getByRole("button", { name: "Activează veniturile", exact: true })
    .click();
  await expect(
    device.getByRole("button", {
      name: "Dezactivează veniturile",
      exact: true,
    }),
  ).toBeVisible();
  financeOptions = await (
    await request.post("/api/shortcut/finance-options", { headers })
  ).json();
  expect(financeOptions.income_enabled).toBe(true);
  expect(financeOptions.income_categories.Bonus).toBeTruthy();
  incomePayload.category_id = financeOptions.income_categories.Salariu;
  response = await request.post("/api/shortcut/transactions", {
    headers,
    data: incomePayload,
  });
  expect(response.status()).toBe(201);
  const incomeReceipt = await response.json();
  expect(incomeReceipt.kind).toBe("income");
  expect(incomeReceipt.amount_minor).toBe(125050);
  expect(incomeReceipt.message).toContain("Venit salvat");
  expect(response.headers()["cache-control"]).toContain("no-store");
  expect(
    (
      await request.post("/api/shortcut/transactions", {
        headers,
        data: incomePayload,
      })
    ).status(),
  ).toBe(200);
  expect(
    (
      await request.post("/api/shortcut/transactions", {
        headers,
        data: { ...incomePayload, kind: "expense" },
      })
    ).status(),
  ).toBe(422);
  expect(
    (
      await request.post("/api/shortcut/transactions", {
        headers,
        data: { ...incomePayload, account_id: "forged" },
      })
    ).status(),
  ).toBe(422);
  // The unified expense endpoint shares idempotency with the original shortcut.
  expect(
    (
      await request.post("/api/shortcut/transactions", {
        headers,
        data: { ...payload, kind: "expense" },
      })
    ).status(),
  ).toBe(200);
  await page.goto("/transactions");
  await expect(
    page.getByRole("heading", { name: "Salariu din Shortcut", exact: true }),
  ).toHaveCount(1);
  await page.goto("/iphone");
  await device
    .getByRole("button", { name: "Dezactivează veniturile", exact: true })
    .click();
  await expect(
    device.getByRole("button", { name: "Activează veniturile", exact: true }),
  ).toBeVisible();
  expect(
    (
      await request.post("/api/shortcut/transactions", {
        headers,
        data: { ...incomePayload, request_id: "disabled-income-1" },
      })
    ).status(),
  ).toBe(403);
  await device.getByText("Revocă accesul", { exact: true }).click();
  await device
    .getByLabel("Confirm revocarea accesului acestui telefon")
    .check();
  await device
    .getByRole("button", { name: "Revocă telefonul", exact: true })
    .click();
  await expect(device).toHaveCount(0);
  expect(
    (await request.post("/api/shortcut/options", { headers })).status(),
  ).toBe(401);
  expect(
    (
      await request.post("/api/shortcut/expenses", { headers, data: payload })
    ).status(),
  ).toBe(401);
  await page.goto("/transactions");
  await expect(
    page.getByRole("heading", {
      name: "Cheltuială Shortcut Cash",
      exact: true,
    }),
  ).toHaveCount(1);
});

test("dashboard exposes income and every feature; opening balance stays distinct from earned income", async ({
  page,
}) => {
  await login(page, "c@fintrack.invalid");
  await page.goto("/settings");
  const initial = card(page, "Cont personal");
  await initial
    .getByText("Modifică numele sau soldul inițial", { exact: true })
    .click();
  await initial.getByLabel("Sold inițial (în moneda contului)").fill("10000");
  await initial
    .getByRole("button", { name: "Salvează modificările", exact: true })
    .click();
  await expect(initial.getByText("10.000 MDL", { exact: true })).toBeVisible();
  await page.goto("/");
  const incomeStat = page
    .locator(".fin-month-numbers > div")
    .filter({ hasText: "Venituri lunare" });
  const balanceStat = page
    .locator(".stat-card")
    .filter({ hasText: "Sold total" });
  await expect(incomeStat.locator("dd")).toHaveText("0 MDL");
  await expect(balanceStat.locator(".stat-value")).toHaveText("10.000 MDL");
  await expect(
    page.getByRole("heading", {
      name: "Începe cu primul venit sau prima cheltuială",
    }),
  ).toBeVisible();
  await expect(
    page.getByText(/Acesta nu se numără ca venit lunar/),
  ).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Navigare principală" });
  for (const href of [
    "/settings",
    "/budgets",
    "/goals",
    "/transactions",
    "/transfers",
  ])
    await expect(nav.locator(`a[href="${href}"]`)).toBeVisible();
  await expect(nav.locator('a[href="/investments"]')).toHaveCount(0);
  await page
    .getByRole("navigation", { name: "Acțiuni rapide pe panou" })
    .getByRole("link", { name: "Adaugă în FinTrack", exact: true })
    .click();
  await expect(page).toHaveURL(/create=add#transaction-form/);
  let form = activeComposer(page);
  await kindTab(form, "income").click();
  for (const [description, amount, category] of [
    ["Salariu din panou", "2500", "Salariu"],
    ["Al doilea venit", "500", "Alte venituri"],
  ]) {
    await draftNote(form, description);
    await form.getByLabel("Sumă (MDL)").filter({ visible: true }).fill(amount);
    await pickCategory(form, category);
    await saveEntry(form).click();
    await expect(form.getByRole("status")).toContainText("adăugată");
    await expect(
      form.getByLabel("Descriere (opțională)").filter({ visible: true }),
    ).toHaveValue("");
    await expect(kindTab(form, "income")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  }
  await page.goto("/");
  await expect(incomeStat.locator("dd")).toHaveText("3.000 MDL");
  await expect(balanceStat.locator(".stat-value")).toHaveText("13.000 MDL");
  await expect(
    page.getByRole("heading", {
      name: "Începe cu primul venit sau prima cheltuială",
    }),
  ).toHaveCount(0);
  await page
    .getByRole("navigation", { name: "Acțiuni rapide pe panou" })
    .getByRole("link", { name: "Adaugă în FinTrack", exact: true })
    .click();
  form = activeComposer(page);
  await expect(kindTab(form, "expense")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    form.getByRole("button", { name: "Salariu", exact: true }),
  ).toHaveCount(0);
  await draftNote(form, "Plată invalidă păstrată");
  await form.getByLabel("Sumă (MDL)").filter({ visible: true }).fill("0");
  await pickCategory(form, "Alimente");
  await saveEntry(form).click();
  await expect(form.getByRole("alert")).toContainText("mai mare decât zero");
  await expect(
    form.getByLabel("Descriere (opțională)").filter({ visible: true }),
  ).toHaveValue("Plată invalidă păstrată");
  await expect(
    form.getByLabel("Sumă (MDL)").filter({ visible: true }),
  ).toHaveValue("0");
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Finanțele tale", exact: true }),
  ).toBeVisible();
  await expect(balanceStat.locator(".stat-value")).toHaveText("13.000 MDL");
  await page.screenshot({
    path: "artifacts/dashboard-actions-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page
      .getByRole("navigation", { name: "Acțiuni rapide pe panou" })
      .getByRole("link", { name: "Adaugă în FinTrack", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "artifacts/dashboard-actions-mobile.png",
    fullPage: true,
  });
});

test("complete finance: transfers stay neutral, recurring confirmation posts once, and CSV preview/import/reimport is safe", async ({
  page,
}) => {
  await login(page, "d@fintrack.invalid");
  await page.goto("/settings");
  let c = card(page, "Cont personal");
  await c
    .getByText("Modifică numele sau soldul inițial", { exact: true })
    .click();
  await c.getByLabel("Sold inițial (în moneda contului)").fill("1000");
  await c
    .getByRole("button", { name: "Salvează modificările", exact: true })
    .click();
  await expect(c.getByText("1.000 MDL", { exact: true })).toBeVisible();
  c = card(page, "Adaugă un cont");
  await c.getByLabel("Numele contului").fill("Numerar complet");
  await c.getByRole("button", { name: "Adaugă înregistrarea" }).click();
  await expect(
    page.getByRole("heading", { name: "Numerar complet", exact: true }),
  ).toBeVisible();
  await page.goto("/transfers");
  let f = card(page, "Un transfer nou");
  await f
    .getByRole("combobox", { name: "Din contul", exact: true })
    .selectOption({ label: "Cont personal · MDL" });
  await f
    .getByRole("combobox", { name: "În contul", exact: true })
    .selectOption({ label: "Numerar complet · MDL" });
  await f.getByLabel("Sumă transferată (MDL)").fill("100");
  await f
    .getByRole("button", { name: "Înregistrează transferul", exact: true })
    .click();
  await expect(
    card(page, "Cont personal").getByText("900 MDL", { exact: true }),
  ).toBeVisible();
  await expect(
    card(page, "Numerar complet").getByText("100 MDL", { exact: true }),
  ).toBeVisible();
  const transfer = card(page, "Cont personal → Numerar complet");
  await transfer.getByText("Editează transferul", { exact: true }).click();
  await transfer.getByLabel("Sumă transferată (MDL)").fill("50");
  await transfer
    .getByRole("button", { name: "Salvează transferul", exact: true })
    .click();
  await expect(
    card(page, "Cont personal").getByText("950 MDL", { exact: true }),
  ).toBeVisible();
  await transfer.getByText("Șterge transferul", { exact: true }).click();
  await transfer.getByLabel("Confirm ștergerea", { exact: true }).check();
  await transfer
    .getByRole("button", { name: "Șterge definitiv", exact: true })
    .click();
  await expect(transfer).toHaveCount(0);
  await expect(
    card(page, "Cont personal").getByText("1.000 MDL", { exact: true }),
  ).toBeVisible();
  f = card(page, "Un transfer nou");
  await f
    .getByRole("combobox", { name: "Din contul", exact: true })
    .selectOption({ label: "Cont personal · MDL" });
  await f
    .getByRole("combobox", { name: "În contul", exact: true })
    .selectOption({ label: "Numerar complet · MDL" });
  await f.getByLabel("Sumă transferată (MDL)").fill("200");
  await f
    .getByRole("button", { name: "Înregistrează transferul", exact: true })
    .click();
  await expect(
    card(page, "Cont personal").getByText("800 MDL", { exact: true }),
  ).toBeVisible();
  await page.goto("/");
  await expect(
    page
      .locator(".stat-card")
      .filter({ hasText: "Sold total" })
      .locator(".stat-value"),
  ).toHaveText("1.000 MDL");
  await expect(
    page
      .locator(".fin-month-numbers > div")
      .filter({ hasText: "Venituri lunare" })
      .locator("dd"),
  ).toHaveText("0 MDL");
  await expect(
    page
      .locator(".fin-month-numbers > div")
      .filter({ hasText: "Cheltuieli lunare" })
      .locator("dd"),
  ).toHaveText("0 MDL");
  await page.goto("/recurring");
  f = card(page, "O regulă nouă");
  await f.getByLabel("Denumire", { exact: true }).fill("Abonament complet");
  await f.getByLabel("Sumă recurentă (MDL)").fill("25");
  await f
    .getByRole("combobox", { name: "Categoria regulii", exact: true })
    .selectOption({ label: "Alimente" });
  await f.getByRole("button", { name: "Creează regula", exact: true }).click();
  let rule = card(page, "Abonament complet");
  await expect(rule).toBeVisible();
  await page.goto("/recurring");
  await expect(card(page, "Abonament complet")).toBeVisible();
  rule = card(page, "Abonament complet");
  await rule.getByText("Confirmă scadența", { exact: true }).click();
  await rule.getByLabel(/Confirm că această scadență/).check();
  await rule
    .getByRole("button", { name: "Înregistrează scadența", exact: true })
    .click();
  await expect(
    rule.getByText("1 scadențe înregistrate", { exact: true }),
  ).toBeVisible();
  await expect(
    rule.getByRole("button", { name: "Înregistrează scadența", exact: true }),
  ).toBeDisabled();
  await rule.getByText("Editează sau pune în pauză", { exact: true }).click();
  await rule
    .getByRole("combobox", { name: "Starea regulii", exact: true })
    .selectOption("false");
  await rule
    .getByRole("button", { name: "Salvează regula", exact: true })
    .click();
  await expect(rule.getByText(/Scadență:.*În pauză/)).toBeVisible();
  await rule.getByText("Șterge regula", { exact: true }).click();
  await rule.getByLabel("Confirm ștergerea", { exact: true }).check();
  await rule
    .getByRole("button", { name: "Șterge definitiv", exact: true })
    .click();
  await expect(rule).toHaveCount(0);
  await page.goto("/transactions");
  await expect(
    page.getByRole("heading", { name: "Abonament complet", exact: true }),
  ).toHaveCount(1);
  const csv = `data;descriere;tip;suma;categorie;metoda\n${today()};Salariu CSV;venit;150;Salariu;card\n${today()};Pâine CSV;cheltuiala;10;Alimente;cash\n${today()};Pâine CSV;cheltuiala;10;Alimente;cash`;
  async function preview(text: string) {
    await page.getByLabel("Fișier CSV").setInputFiles({
      name: "istoric.csv",
      mimeType: "text/csv",
      buffer: Buffer.from(text),
    });
    await page
      .getByRole("button", { name: "Verifică fișierul", exact: true })
      .click();
  }
  await page.goto("/import");
  await preview(csv);
  await expect(
    page.getByRole("heading", { name: "Previzualizare: 3 tranzacții valide" }),
  ).toBeVisible();
  const other = await page.context().newPage();
  await other.goto("/transactions");
  await expect(
    other.getByRole("heading", { name: "Salariu CSV", exact: true }),
  ).toHaveCount(0);
  await other.close();
  await page.getByLabel("Confirm importul tranzacțiilor verificate").check();
  await page
    .getByRole("button", { name: "Confirmă importul", exact: true })
    .click();
  await expect(page.locator(".form-success[role=status]")).toContainText(
    "3 adăugate, 0 duplicate ignorate",
  );
  await preview(csv);
  await page.getByLabel("Confirm importul tranzacțiilor verificate").check();
  await page
    .getByRole("button", { name: "Confirmă importul", exact: true })
    .click();
  await expect(page.locator(".form-success[role=status]")).toContainText(
    "0 adăugate, 3 duplicate ignorate",
  );
  await preview(
    `data;descriere;tip;suma;categorie;metoda\n${today()};Eroare;venit;10;Nu există;card`,
  );
  await expect(page.locator(".form-error[role=alert]")).toContainText(
    "Categoria nu există",
  );
  await expect(
    page.getByRole("button", { name: "Confirmă importul", exact: true }),
  ).toHaveCount(0);
  await page.goto("/transactions");
  await expect(
    page.getByRole("heading", { name: "Pâine CSV", exact: true }),
  ).toHaveCount(2);
  await expect(
    page.getByRole("heading", { name: "Salariu CSV", exact: true }),
  ).toHaveCount(1);
  await page.goto("/");
  await expect(
    page
      .locator(".stat-card")
      .filter({ hasText: "Sold total" })
      .locator(".stat-value"),
  ).toHaveText("1.105 MDL");
  await expect(
    page
      .locator(".fin-month-numbers > div")
      .filter({ hasText: "Venituri lunare" })
      .locator("dd"),
  ).toHaveText("150 MDL");
  await expect(
    page
      .locator(".fin-month-numbers > div")
      .filter({ hasText: "Cheltuieli lunare" })
      .locator("dd"),
  ).toHaveText("45 MDL");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/transfers");
  await expect(
    page.getByRole("heading", {
      name: "Transferuri între conturi",
      exact: true,
    }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("EUR accounts keep separate totals and receivables settle into history", async ({
  page,
  browser,
}) => {
  await login(page, "e@fintrack.invalid");
  await page.goto("/settings");
  const account = card(page, "Adaugă un cont");
  await account.getByLabel("Numele contului").fill("Economii euro");
  await account
    .getByLabel("Moneda contului", { exact: true })
    .selectOption("EUR");
  await account.getByLabel("Sold inițial (în moneda contului)").fill("500");
  await account.getByRole("button", { name: "Adaugă înregistrarea" }).click();
  await expect(card(page, "Economii euro")).toContainText("500 EUR");
  await page.goto("/transactions");
  await page
    .getByRole("button", { name: "Adaugă o tranzacție", exact: true })
    .click();
  const entry = activeComposer(page);
  await kindTab(entry, "income").click();
  await draftNote(entry, "Salariu în euro");
  await entry
    .getByRole("combobox", { name: "Cont", exact: true })
    .selectOption({ label: "Economii euro · EUR" });
  await entry
    .getByLabel("Sumă (EUR)", { exact: true })
    .filter({ visible: true })
    .fill("120");
  await pickCategory(entry, "Salariu");
  await saveEntry(entry).click();
  await expect(entry.getByRole("status")).toContainText("adăugată");
  await page.keyboard.press("Escape");
  await expect(
    page.locator(".ft-ledger-row").filter({ hasText: "Salariu în euro" }),
  ).toContainText("120 EUR");
  await page.goto("/");
  await page
    .getByRole("group", { name: "Moneda soldului" })
    .getByRole("button", { name: "EUR", exact: true })
    .click();
  await expect(page.locator(".ft-orbit-balance .stat-value")).toContainText(
    "620 EUR",
  );
  await expect(page.locator(".fin-overview")).toContainText("0 MDL");
  await page.goto("/reports?currency=EUR");
  await expect(page.locator(".stats-grid")).toContainText("120 EUR");
  await page.goto("/reports?currency=MDL");
  await expect(page.locator(".stats-grid")).toContainText("0 MDL");
  await page.goto("/debts");
  const form = card(page, "Adaugă o datorie");
  await form.getByLabel("Cine îți datorează bani?").fill("Ion · test");
  await form.getByLabel("Moneda datoriei").selectOption("EUR");
  await form
    .getByLabel("Sumă (EUR)", { exact: true })
    .filter({ visible: true })
    .fill("75,50");
  await form.getByLabel("Detalii (opțional)").fill("Împrumut personal");
  await form.getByRole("button", { name: "Adaugă datoria" }).click();
  let debt = card(page, "Ion · test");
  await expect(debt).toContainText("75,5 EUR");
  await expect(card(page, "De primit în EUR")).toContainText("75,5 EUR");
  await debt.getByLabel("Confirm că am primit toată suma").check();
  await debt.getByRole("button", { name: "Marchează achitat" }).click();
  await expect(debt).toHaveCount(0);
  await expect(card(page, "De primit în EUR")).toContainText("0 EUR");
  await page.getByRole("link", { name: /Istoric achitate/ }).click();
  debt = card(page, "Ion · test");
  await expect(debt).toContainText("Achitat la");
  await debt.getByLabel("Confirm că datoria este încă neachitată").check();
  await debt.getByRole("button", { name: "Mută în lista activă" }).click();
  await expect(debt).toHaveCount(0);
  await page.goto("/debts");
  await expect(card(page, "Ion · test")).toBeVisible();
  const context = await browser.newContext();
  const other = await context.newPage();
  await login(other, "b@fintrack.invalid");
  await other.goto("/debts");
  await expect(card(other, "Ion · test")).toHaveCount(0);
  await context.close();
  await page.goto("/settings");
  const category = card(page, "Adaugă o categorie");
  await category
    .getByLabel("Numele categoriei")
    .fill(
      "Altele · descriere foarte lungă pentru verificarea aspectului pe telefon",
    );
  await category.getByRole("button", { name: "Adaugă înregistrarea" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  const heading = page
    .locator(".category-card-heading")
    .filter({ hasText: "Altele · descriere foarte lungă" });
  await expect(heading).toBeVisible();
  const boxes = await heading.evaluate((el) => {
    const title = el.querySelector("h2")!.getBoundingClientRect(),
      badge = el.querySelector(".category")!.getBoundingClientRect();
    return {
      overlap:
        title.left < badge.right &&
        title.right > badge.left &&
        title.top < badge.bottom &&
        title.bottom > badge.top,
      overflow: document.documentElement.scrollWidth > innerWidth,
    };
  });
  expect(boxes.overlap).toBe(false);
  expect(boxes.overflow).toBe(false);
  await page.screenshot({
    path: "artifacts/euro-accounts-categories-mobile.png",
    fullPage: true,
  });
  await page.goto("/");
  await page
    .getByRole("group", { name: "Moneda soldului" })
    .getByRole("button", { name: "EUR", exact: true })
    .click();
  await expect(page.locator(".ft-orbit-balance .stat-value")).toContainText(
    "620 EUR",
  );
});

test("automatic budgets allocate salaries, carry balances, reserve investments and emergency funds", async ({
  page,
}) => {
  await login(page, "f@fintrack.invalid");
  await page.goto("/budgets");
  await page.getByLabel("Moneda bugetelor automate").selectOption("MDL");
  await page
    .getByLabel("Activez împărțirea automată", { exact: false })
    .check();
  await page
    .getByRole("button", { name: "Activează bugetele automate" })
    .click();
  const auto = page.getByRole("region", { name: "Bugete automate MDL" });
  await expect(auto).toBeVisible();
  const budget = (name: string) =>
    auto
      .locator("[data-slot=card]")
      .filter({ has: page.getByRole("heading", { name, exact: true }) });
  await expect(budget("Fond de urgență")).toContainText("0 MDL");
  async function entry(
    kind: "income" | "expense",
    description: string,
    amount: string,
    category: string,
  ) {
    await page.goto("/transactions");
    await page
      .getByRole("button", { name: "Adaugă o tranzacție", exact: true })
      .click();
    const form = activeComposer(page);
    await kindTab(form, kind).click();
    await draftNote(form, description);
    await form.getByLabel("Sumă (MDL)").filter({ visible: true }).fill(amount);
    await pickCategory(form, category);
    await saveEntry(form).click();
    await expect(form.getByRole("status")).toContainText("adăugată");
  }
  await entry("income", "Salariu auto", "10000", "Salariu");
  await page.goto("/budgets");
  await expect(budget("Alimente")).toContainText("2.500 MDL");
  await expect(budget("Investiții")).toContainText("1.500 MDL");
  await expect(budget("Fond de urgență")).toContainText("1.000 MDL");
  await page.setViewportSize({ width: 390, height: 844 });
  const food = budget("Alimente");
  await swipeDisclosure(
    food.getByRole("heading", { name: "Alimente", exact: true }),
    235,
    110,
  );
  await expect(
    food.getByRole("button", { name: "Vezi repartizarea" }),
  ).toBeVisible();
  await swipeDisclosure(
    food.getByRole("heading", { name: "Alimente", exact: true }),
    110,
    235,
  );
  await expect(
    food.getByRole("button", { name: "Vezi repartizarea" }),
  ).not.toBeVisible();
  await expect(food.locator(".stat-value")).toHaveText("2.500 MDL");
  await page.setViewportSize({ width: 1280, height: 720 });

  await entry("expense", "Cumpărături", "500", "Alimente");
  await entry("income", "Bonus auto", "2000", "Alte venituri");
  await page.goto("/budgets");
  await expect(budget("Alimente").locator(".stat-value")).toHaveText(
    "2.500 MDL",
  );
  await expect(budget("Investiții").locator(".stat-value")).toHaveText(
    "1.800 MDL",
  );
  await expect(budget("Fond de urgență").locator(".stat-value")).toHaveText(
    "1.200 MDL",
  );
  await page.goto("/settings#budget-percentages");
  const config = card(page, "Procente MDL");
  await config.getByLabel("Alimente (%)", { exact: true }).fill("30");
  await config.getByLabel("Locuință (%)", { exact: true }).fill("20");
  await config.getByRole("button", { name: "Salvează procentele" }).click();
  await expect(config.getByRole("status")).toContainText("Plan salvat");
  await page.goto("/budgets");
  await expect(budget("Alimente").locator(".stat-value")).toHaveText(
    "2.500 MDL",
  );
  await entry("income", "Încasare nouă", "1000", "Alte venituri");
  await page.goto("/budgets");
  await expect(budget("Alimente").locator(".stat-value")).toHaveText(
    "2.800 MDL",
  );
  await expect(budget("Locuință").locator(".stat-value")).toHaveText(
    "3.200 MDL",
  );
  await page.goto("/settings#budget-percentages");
  await config.getByLabel("Împărțirea veniturilor noi").selectOption("false");
  await config.getByRole("button", { name: "Salvează procentele" }).click();
  await expect(config.getByRole("status")).toContainText("Plan salvat");
  await page.goto("/budgets");
  await expect(auto).toContainText("În pauză");
  await entry("income", "Venit în pauză", "500", "Alte venituri");
  await page.goto("/");
  await expect(page.locator(".fin-overview")).toContainText("13.000 MDL");
  await page.goto("/budgets");
  const section = page.getByRole("region", { name: "Bugete automate MDL" });
  await expect(section).toContainText("2.800 MDL");
  await expect(section).toContainText("1.950 MDL");
  await expect(section.getByText("Am investit suma disponibilă")).toHaveCount(
    0,
  );
  await page.goto("/transactions");
  await expect(
    page.getByRole("heading", {
      name: "Investiție confirmată din buget",
      exact: true,
    }),
  ).toHaveCount(0);
  await page.goto("/settings#budget-percentages");
  await config.getByLabel("Împărțirea veniturilor noi").selectOption("true");
  await config.getByRole("button", { name: "Salvează procentele" }).click();
  await expect(config.getByRole("status")).toContainText("Plan salvat");
  await entry("income", "Venit după investiție", "1000", "Alte venituri");
  await page.goto("/budgets");
  await expect(budget("Investiții").locator(".stat-value")).toHaveText(
    "2.100 MDL",
  );
});

test("redesign: connected responsive layouts and persistent themes", async ({
  page,
}) => {
  test.setTimeout(240000);
  await login(page, "a@fintrack.invalid");
  for (const theme of ["light", "dark"]) {
    await page.evaluate((value) => {
      localStorage.setItem("fintrack.theme", value);
    }, theme);
    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 960 });
      for (const route of [
        "/",
        "/transactions",
        "/investments",
        "/budgets",
        "/analytics",
        "/reports",
        "/settings",
      ]) {
        await page.goto(route);
        await page.waitForLoadState("networkidle");
        await page.evaluate(() => document.fonts.ready);
        await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
        await expect(page.locator("main")).toBeVisible();
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          `${route} ${theme} ${width}`,
        ).toBe(true);
        await page.screenshot({
          path: `artifacts/redesign-${route.slice(1) || "dashboard"}-${theme}-${width}.png`,
          fullPage: true,
          caret: "initial",
        });
      }
    }
  }
  await page
    .getByRole("button", { name: "Temă luminoasă", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await page
    .getByRole("button", { name: "Tema dispozitivului", exact: true })
    .filter({ visible: true })
    .first()
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.goto("/reports?currency=EUR");
  await expect(page.getByLabel("Moneda raportului")).toHaveValue("EUR");
  await page.goto("/transactions");
  await page
    .getByRole("button", { name: "Adaugă o tranzacție", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Adaugă o tranzacție", exact: true }),
  ).toBeFocused();
  await page.setViewportSize({ width: 320, height: 780 });
  for (const route of [
    "/",
    "/transactions",
    "/investments",
    "/budgets",
    "/analytics",
    "/reports",
    "/settings",
    "/debts",
    "/recurring",
    "/transfers",
    "/import",
    "/iphone",
    "/goals",
    "/decision-lab",
    "/quick-expense",
  ]) {
    await page.goto(route);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `320px ${route}`,
    ).toBe(true);
  }
});

test("loans: native opt-in, cash balances, no salary allocation, browser creation and full repayments", async ({
  page,
  playwright,
  browser,
}) => {
  await login(page, "g@fintrack.invalid");
  await page.goto("/settings");
  const account = card(page, "Adaugă un cont");
  await account.getByLabel("Numele contului").fill("Cash împrumuturi");
  await account.getByLabel("Sold inițial (în moneda contului)").fill("1000");
  await account.getByRole("button", { name: "Adaugă înregistrarea" }).click();
  await expect(
    page.getByRole("heading", { name: "Cash împrumuturi", exact: true }),
  ).toBeVisible();
  await page.goto("/iphone");
  const form = card(page, "Conectează un iPhone");
  await form.getByLabel("Numele telefonului").fill("Telefon împrumuturi");
  await form
    .getByLabel("Cont pentru Cash")
    .selectOption({ label: "Cash împrumuturi · MDL" });
  await form
    .getByLabel("Cont pentru Card")
    .selectOption({ label: "Cont personal · MDL" });
  await form
    .getByRole("button", { name: "Conectează telefonul", exact: true })
    .click();
  const token = await page.getByLabel("Tokenul telefonului").inputValue();
  const api = await playwright.request.newContext({
    baseURL: "http://127.0.0.1:3002",
    extraHTTPHeaders: { Authorization: "Bearer " + token },
  });
  const payload = {
    request_id: "loan-native-integration-01",
    direction: "lent",
    person: "Ana împrumut QA",
    amount: "250",
    payment_method: "cash",
    description: "Împrumut de test local",
  };
  expect(
    (await api.post("/api/shortcut/loans", { data: payload })).status(),
  ).toBe(403);
  const device = card(page, "Telefon împrumuturi");
  await device
    .getByRole("button", { name: "Activează împrumuturile", exact: true })
    .click();
  await expect(device.getByRole("status")).toContainText(
    "Împrumuturi activate",
  );
  const result = await api.post("/api/shortcut/loans", { data: payload });
  expect(result.status()).toBe(201);
  expect((await result.json()).message).toContain("Împrumut dat salvat");
  expect(
    (await api.post("/api/shortcut/loans", { data: payload })).status(),
  ).toBe(200);
  expect(
    (
      await api.post("/api/shortcut/loans", {
        data: { ...payload, amount: "251" },
      })
    ).status(),
  ).toBe(409);
  await page.goto("/");
  await expect(page.locator(".fin-overview")).toContainText("750 MDL");
  await expect(page.locator(".fin-overview")).toContainText("Venituri lunare");
  await expect(page.locator(".fin-overview")).not.toContainText("250 MDL");
  await expect(
    page.getByRole("region", { name: "Situația împrumuturilor" }),
  ).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  const dashboardLoans = page
    .getByRole("main")
    .getByRole("link", { name: "Împrumuturi", exact: true });
  await expect(dashboardLoans).toBeVisible();
  await dashboardLoans.click();
  await expect(page).toHaveURL(/\/debts$/);
  await expect(page.locator("main")).toContainText("250 MDL");
  await page
    .locator(".mobile-bar")
    .getByRole("button", { name: "Deschide meniul" })
    .click();
  await expect(
    page
      .getByRole("navigation", { name: "Navigare principală" })
      .getByRole("link", { name: "Împrumuturi", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 1280, height: 720 });
  const borrowed = await api.post("/api/shortcut/loans", {
    data: {
      ...payload,
      request_id: "loan-native-integration-02",
      direction: "borrowed",
      person: "Ion împrumut QA",
      amount: "100",
    },
  });
  expect(borrowed.status()).toBe(201);
  await page.goto("/debts");
  const ana = card(page, "Ana împrumut QA");
  await expect(ana).toContainText("De primit");
  const ion = card(page, "Ion împrumut QA");
  await expect(ion).toContainText("De restituit");
  await page.setViewportSize({ width: 375, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "artifacts/loans-mobile.png",
    fullPage: true,
    caret: "initial",
  });
  await ana.getByText("Înregistrează rambursarea", { exact: true }).click();
  await ana
    .getByLabel("Cont pentru rambursare")
    .selectOption({ label: "Cash împrumuturi · MDL" });
  await ana
    .getByLabel("Confirm că am primit integral", { exact: false })
    .check();
  await ana
    .getByRole("button", { name: "Confirmă rambursarea integrală" })
    .click();
  await expect(ana).toHaveCount(0);
  await ion.getByText("Înregistrează rambursarea", { exact: true }).click();
  await ion
    .getByLabel("Confirm că am restituit integral", { exact: false })
    .check();
  await ion
    .getByRole("button", { name: "Confirmă rambursarea integrală" })
    .click();
  await expect(ion).toHaveCount(0);
  await page.goto("/");
  await expect(page.locator(".fin-overview")).toContainText("1.000 MDL");
  await page.goto("/reports");
  await expect(page.locator(".stats-grid")).not.toContainText("100 MDL");
  await expect(page.locator(".stats-grid")).toContainText("0 MDL");
  await page.goto("/debts?view=history");
  await expect(card(page, "Ana împrumut QA")).toContainText("Rambursat");
  await expect(card(page, "Ion împrumut QA")).toContainText("Rambursat");
  await page.goto("/debts");
  await page
    .getByRole("button", { name: "Adaugă împrumut", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Tipul împrumutului").selectOption("borrowed");
  await dialog
    .getByLabel("Persoana", { exact: true })
    .fill("Maria împrumut UI");
  await dialog
    .getByLabel("Contul împrumutului")
    .selectOption({ label: "Cash împrumuturi · MDL" });
  await dialog.getByLabel("Sumă împrumut (MDL)").fill("80");
  await dialog.getByRole("button", { name: "Salvează împrumutul" }).click();
  await expect(dialog.getByRole("status")).toContainText("Împrumut salvat");
  await dialog.getByRole("button", { name: "Închide dialogul" }).click();
  await expect(card(page, "Maria împrumut UI")).toContainText("80 MDL");
  const context = await browser.newContext();
  const other = await context.newPage();
  await login(other, "b@fintrack.invalid");
  await other.goto("/debts");
  await expect(
    other.getByRole("heading", {
      name: /Ana împrumut QA|Ion împrumut QA|Maria împrumut UI/,
    }),
  ).toHaveCount(0);
  await context.close();
  await page.goto("/iphone");
  await device
    .getByRole("button", { name: "Dezactivează împrumuturile" })
    .click();
  await expect(device.getByRole("status")).toContainText(
    "Împrumuturi dezactivate",
  );
  expect(
    (
      await api.post("/api/shortcut/loans", {
        data: { ...payload, request_id: "loan-native-integration-disabled" },
      })
    ).status(),
  ).toBe(403);
  await api.dispose();
});

test("Cash/Card wallets and opening debt repayment keep real balances separate", async ({
  page,
}) => {
  await login(page, "h@fintrack.invalid");
  for (const [name, type, amount] of [
    ["Cash separat", "cash", "100"],
    ["Card separat", "card", "200"],
  ]) {
    await page.goto("/settings");
    const form = card(page, "Adaugă un cont");
    await form.getByLabel("Numele contului").fill(name);
    await form.getByLabel("Tipul contului").selectOption(type);
    await form.getByLabel("Sold inițial (în moneda contului)").fill(amount);
    await form.getByRole("button", { name: "Adaugă înregistrarea" }).click();
    await expect(
      page.getByRole("heading", { name, exact: true }),
    ).toBeVisible();
  }
  for (const [method, amount] of [
    ["cash", "25"],
    ["card", "40"],
  ]) {
    await page.goto("/transactions");
    await page
      .getByRole("button", { name: "Adaugă o tranzacție", exact: true })
      .click();
    const form = activeComposer(page);
    await draftNote(form, "Plată " + method);
    await form.getByRole("button", { name: "Numerar", exact: true }).click();
    await form
      .locator('[name="account_id"]')
      .selectOption({ label: "Cash separat · MDL" });
    await form
      .getByRole("button", {
        name: method === "cash" ? "Numerar" : "Card",
        exact: true,
      })
      .click();
    await expect(
      form
        .getByRole("combobox", { name: "Cont", exact: true })
        .locator("option:checked"),
    ).toHaveText((method === "cash" ? "Cash" : "Card") + " separat · MDL");
    await form.getByLabel("Sumă (MDL)").filter({ visible: true }).fill(amount);
    await pickCategory(form, "Alimente");
    await saveEntry(form).click();
    await expect(form.getByRole("status")).toContainText("adăugată");
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("heading", { name: "Plată " + method, exact: true }),
    ).toBeVisible();
  }
  await page.goto("/");
  const wallets = page.getByRole("definition");
  const summary = page.getByLabel("Solduri separate MDL");
  await expect(summary).toContainText("75 MDL");
  await expect(summary).toContainText("160 MDL");
  await expect(page.locator(".ft-studio-balance")).toContainText("235 MDL");
  await page.goto("/debts");
  await page
    .getByRole("button", { name: "Adaugă împrumut", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Persoana", { exact: true })
    .fill("Datorie existentă QA");
  await dialog
    .getByLabel("Contul împrumutului")
    .selectOption({ label: "Cash separat · MDL" });
  await dialog.getByLabel("Sumă împrumut (MDL)").fill("250");
  await dialog
    .getByLabel("Împrumut existent înainte", { exact: false })
    .check();
  await dialog.getByRole("button", { name: "Salvează împrumutul" }).click();
  await expect(dialog.getByRole("status")).toContainText(
    "Soldul nu a fost modificat",
  );
  await dialog.getByRole("button", { name: "Închide dialogul" }).click();
  await page.goto("/");
  await expect(page.locator(".ft-studio-balance")).toContainText("235 MDL");
  await page.goto("/debts");
  const loan = card(page, "Datorie existentă QA");
  await expect(loan).toContainText("Datorie de început");
  await loan.getByText("Înregistrează rambursarea", { exact: true }).click();
  await loan
    .getByLabel("Cont pentru rambursare")
    .selectOption({ label: "Card separat · MDL" });
  await loan
    .getByLabel("Confirm că am primit integral", { exact: false })
    .check();
  await loan
    .getByRole("button", { name: "Confirmă rambursarea integrală" })
    .click();
  await expect(loan).toHaveCount(0);
  await page.goto("/");
  await expect(summary).toContainText("75 MDL");
  await expect(summary).toContainText("410 MDL");
  await expect(page.locator(".ft-studio-balance")).toContainText("485 MDL");
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect
      .poll(
        () =>
          page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        { message: `Wallet layout at ${width}px after chart resize` },
      )
      .toBe(true);
    await page.screenshot({
      path: `artifacts/wallets-${width}.png`,
      fullPage: true,
    });
  }
  await expect(wallets).not.toHaveCount(0);
});

test("widget pairing reads only real MDL budgets and revocation removes access", async ({
  page,
  playwright,
}) => {
  await login(page, "i@fintrack.invalid");
  await page.goto("/budgets");
  const budget = card(page, "Adaugă un buget");
  await budget
    .getByLabel("Categorie de cheltuieli")
    .selectOption({ label: "Alimente" });
  await budget.getByLabel("Limită lunară (MDL)").fill("100");
  await budget.getByRole("button", { name: "Adaugă înregistrarea" }).click();
  await expect(budget.getByRole("status")).toBeVisible();
  await page.goto("/iphone#widgets");
  const settings = page.getByRole("region", { name: "Widgeturi iPhone" });
  await expect(settings.locator(".widget-instructions")).toHaveCSS(
    "list-style-type",
    "decimal",
  );
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await settings
    .getByRole("button", { name: "Copiază scriptul complet" })
    .click();
  await expect(settings.getByRole("status")).toContainText("Script copiat");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain("Script.complete()");
  expect(copied).toContain("const SITE");
  await settings.getByLabel("Numele widgetului").fill("Widget QA");
  await settings
    .getByRole("button", { name: "Creează cheia widgetului" })
    .click();
  const token = await settings
    .getByLabel("Cheia widgetului", { exact: true })
    .inputValue();
  expect(token).toMatch(/^ft_wg_[a-f0-9]{64}$/);
  const api = await playwright.request.newContext({
    baseURL: "http://127.0.0.1:3002",
    extraHTTPHeaders: { Authorization: "Bearer " + token },
  });
  const response = await api.get("/api/widget/budgets");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toContain("no-store");
  const snapshot = await response.json();
  expect(snapshot.currency).toBe("MDL");
  expect(snapshot.source).toBe("monthly");
  expect(snapshot.budgets).toHaveLength(1);
  expect(snapshot.budgets[0]).toMatchObject({
    name: "Alimente",
    limit_minor: 10000,
    remaining_minor: 10000,
    remaining_percent: 100,
  });
  expect(JSON.stringify(snapshot)).not.toContain(token);
  expect((await page.request.get("/api/widget/budgets")).status()).toBe(401);
  expect(
    (await page.request.get("/api/widget/budgets?token=" + token)).status(),
  ).toBe(401);
  expect(
    (await api.post("/api/shortcut/expenses", { data: {} })).status(),
  ).toBe(401);
  const script = await page.request.get("/widgets/FinTrack.js");
  expect(script.status()).toBe(200);
  expect(await script.text()).toContain("Keychain.set");
  await page.setViewportSize({ width: 375, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await settings.screenshot({ path: "artifacts/widget-setup-mobile.png" });
  const device = card(page, "Widget QA");
  await device.getByLabel("Confirm deconectarea acestui widget").check();
  await device.getByRole("button", { name: "Deconectează widgetul" }).click();
  await expect(device).toHaveCount(0);
  expect((await api.get("/api/widget/budgets")).status()).toBe(401);
  await api.dispose();
});

test("daily composer groups history, supports repeat without saving, and keeps mobile controls usable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await login(page, "daily-compose@fintrack.invalid");
  await page.goto("/settings");
  const account = card(page, "Adaugă un cont");
  await account.getByLabel("Numele contului").fill("Numerar demo");
  await account.getByLabel("Sold inițial (în moneda contului)").fill("200");
  await account.getByRole("button", { name: "Adaugă înregistrarea" }).click();
  await expect(
    page.getByRole("heading", { name: "Numerar demo", exact: true }),
  ).toBeVisible();
  await page.goto("/");
  await page
    .getByRole("link", { name: "Adaugă în FinTrack", exact: true })
    .first()
    .click();
  const form = activeComposer(page);
  await expect(form).toBeVisible();
  await expect(
    form.getByText(/^Detalii ·/).filter({ visible: true }),
  ).toBeVisible();
  await form.getByLabel("Sumă (MDL)").filter({ visible: true }).fill("45,25");
  await pickCategory(form, "Alimente");
  await kindTab(form, "transfer").click();
  await expect(kindTab(form, "transfer")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await kindTab(form, "expense").click();
  await expect(
    form.getByLabel("Sumă (MDL)").filter({ visible: true }),
  ).toHaveValue("45,25");
  expect(
    await form.evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  ).toBe(true);
  const grip = form.locator(".ft-sheet-grip");
  const pointer = {
    pointerId: 1,
    pointerType: "touch",
    isPrimary: true,
    clientX: 155,
  };
  await grip.dispatchEvent("pointerdown", { ...pointer, clientY: 150 });
  await grip.dispatchEvent("pointermove", { ...pointer, clientY: 175 });
  await grip.dispatchEvent("pointerup", { ...pointer, clientY: 175 });
  await expect(form).toBeVisible();
  await grip.dispatchEvent("pointerdown", { ...pointer, clientY: 150 });
  await grip.dispatchEvent("pointermove", { ...pointer, clientY: 282 });
  await grip.dispatchEvent("pointerup", { ...pointer, clientY: 282 });
  await expect(form).not.toBeVisible();
  await page
    .getByRole("button", { name: "Adaugă o tranzacție", exact: true })
    .click();
  await expect(
    form.getByLabel("Sumă (MDL)").filter({ visible: true }),
  ).toHaveValue("45,25");
  await page.screenshot({ path: "artifacts/fintrack-adaugare.png" });
  await saveEntry(form).click();
  await expect(form.getByRole("status")).toContainText("adăugată");
  await kindTab(form, "transfer").click();
  await form
    .getByRole("combobox", { name: "Din contul", exact: true })
    .selectOption({ label: "Numerar demo · MDL" });
  await form
    .getByRole("combobox", { name: "În contul", exact: true })
    .selectOption({ label: "Cont personal · MDL" });
  await form.getByLabel("Sumă transferată (MDL)").fill("20");
  await form.getByRole("button", { name: "Înregistrează transferul" }).click();
  await expect(form.getByRole("status")).toContainText(/transfer/i);
  await page.keyboard.press("Escape");

  const row = page.locator(".ft-touch-row").filter({
    has: page.getByRole("heading", { name: "Alimente", exact: true }),
  });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("45,25");
  await expect(row.locator(".ft-ledger-open")).toHaveCount(0);
  const rowTrigger = row.getByRole("button", {
    name: "Editează tranzacția",
    exact: true,
  });
  await expect(rowTrigger).toBeVisible();
  expect(
    await rowTrigger.evaluate((el) =>
      Math.abs(
        el.clientWidth -
          (el.closest(".ft-row-face") as HTMLElement).clientWidth,
      ),
    ),
  ).toBeLessThan(2);
  await rowTrigger.click({ position: { x: 22, y: 24 } });
  await expect(
    page.getByRole("dialog", { name: "Editează tranzacția" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");

  await expect(page.locator(".ft-ledger-date time")).toHaveAttribute(
    "datetime",
    today(),
  );
  const face = row.locator(".ft-row-face");
  const copy = row.locator(".ft-ledger-copy");
  await copy.scrollIntoViewIfNeeded();
  const rect = await copy.boundingBox();
  if (!rect) throw new Error("Missing touch target");
  const x = Math.round(rect.x + rect.width / 2),
    y = Math.round(rect.y + rect.height / 2);
  const touch = await page.context().newCDPSession(page);
  await touch.send("Emulation.setTouchEmulationEnabled", {
    enabled: true,
    maxTouchPoints: 1,
  });
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y, id: 1 }],
  });
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [{ x: x - 29, y, id: 1 }],
  });
  await expect(row).toHaveAttribute("data-swiping", "");
  expect(
    await face.evaluate(
      (el) => new DOMMatrixReadOnly(getComputedStyle(el).transform).m41,
    ),
  ).toBeLessThan(0);
  await touch.send("Input.dispatchTouchEvent", {
    type: "touchCancel",
    touchPoints: [],
  });
  await expect(row).not.toHaveAttribute("data-swiping", "");
  await expect(row).not.toHaveAttribute("data-revealed", "");
  await touch.send("Emulation.setTouchEmulationEnabled", { enabled: false });
  await touch.detach();

  const rowSwipe = async (x: number, endX: number, endY = 401) => {
    const copy = row.locator(".ft-ledger-copy");
    await copy.dispatchEvent("touchstart", {
      touches: [{ identifier: 1, clientX: x, clientY: 400 }],
    });
    await copy.dispatchEvent("touchmove", {
      touches: [{ identifier: 1, clientX: endX, clientY: endY }],
    });
    await copy.dispatchEvent("touchend", {
      changedTouches: [{ identifier: 1, clientX: endX, clientY: endY }],
    });
  };
  const shortcuts = row.getByRole("group", {
    name: "Acțiuni pentru tranzacție",
  });
  await rowSwipe(245, 222, 515);
  await expect(shortcuts).toHaveCount(0);
  await rowSwipe(245, 110);
  await expect(shortcuts).toBeVisible();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await rowSwipe(100, 245);
  await expect(shortcuts).toHaveCount(0);
  await rowTrigger.dispatchEvent("touchstart", {
    touches: [{ identifier: 1, clientX: 170, clientY: 340 }],
  });
  await expect(shortcuts).toBeVisible();
  await rowTrigger.dispatchEvent("touchend", {
    changedTouches: [{ identifier: 1, clientX: 170, clientY: 340 }],
  });
  const remove = shortcuts.getByRole("button", { name: "Șterge tranzacția" });
  const editAction = shortcuts.getByRole("button", {
    name: "Editează",
    exact: true,
  });
  for (const action of [editAction, remove]) {
    await expect(action).toHaveCSS("border-radius", "50%");
    expect(
      await action.evaluate(
        (el) => el.clientWidth === el.clientHeight && el.clientWidth >= 44,
      ),
    ).toBe(true);
  }
  await remove.click();
  const confirm = page.getByRole("dialog", { name: "Șterge tranzacția?" });
  await expect(confirm).toBeVisible();
  await expect(
    confirm.getByRole("checkbox", { name: "Confirm ștergerea" }),
  ).not.toBeChecked();
  await page.keyboard.press("Escape");
  await expect(confirm).not.toBeVisible();
  await expect(row).toHaveCount(1);
  await expect(shortcuts).toBeVisible();
  await editAction.click();
  await page
    .getByRole("dialog", { name: "Editează tranzacția" })
    .getByRole("link", { name: "Repetă tranzacția" })
    .click();
  await expect(
    form.getByLabel("Sumă (MDL)").filter({ visible: true }),
  ).toHaveValue("45.25");
  await expect(
    form.getByRole("button", { name: "Alimente", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(row).toHaveCount(1);
  await expect(page.locator(".transactions-table")).toHaveCount(0);
  await page.goto("/transfers");
  const transferCard = card(page, "Numerar demo → Cont personal");
  await swipeDisclosure(transferCard.getByRole("heading"), 235, 110);
  await expect(
    transferCard.getByRole("button", { name: "Salvează transferul" }),
  ).toBeVisible();
  await swipeDisclosure(transferCard.getByRole("heading"), 110, 235);
  await expect(
    transferCard.getByRole("button", { name: "Salvează transferul" }),
  ).not.toBeVisible();

  await page.goto("/goals");
  const createGoal = card(page, "Un obiectiv nou");
  await createGoal.getByLabel("Numele obiectivului").fill("Economii demo");
  await createGoal.getByLabel("Suma țintă (MDL)").fill("500");
  await createGoal.getByLabel("Termen dorit").fill("2027-12-31");
  await createGoal.getByRole("button", { name: "Creează obiectivul" }).click();
  const goal = card(page, "Economii demo");
  await expect(goal).toBeVisible();
  await swipeDisclosure(goal.getByRole("heading"), 235, 110);
  await expect(
    goal.getByRole("button", { name: "Înregistrează contribuția" }),
  ).toBeVisible();
  await swipeDisclosure(goal.getByRole("heading"), 110, 235);
  await expect(
    goal.getByRole("button", { name: "Înregistrează contribuția" }),
  ).not.toBeVisible();
});
