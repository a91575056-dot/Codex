import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import {
  divideTransferAmount,
  parseTransferAmount,
} from "../../src/lib/budget-transfer";

test("budget transfer handles cents and keeps the entire amount when split", () => {
  assert.equal(parseTransferAmount("12,09"), 1209);
  assert.equal(parseTransferAmount("0.1"), 10);
  assert.equal(parseTransferAmount("12,099"), null);
  assert.equal(parseTransferAmount("1e2"), null);
  assert.equal(parseTransferAmount("-1"), null);
  assert.deepEqual(divideTransferAmount(1000, 3), [334, 333, 333]);
  assert.deepEqual(divideTransferAmount(2, 4), [1, 1, 0, 0]);
});

test("transfer is owner-scoped, atomic, idempotent and does not write financial transactions", async () => {
  const db = new PGlite();
  const uuid = (n: number) =>
    `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const owner = uuid(1),
    other = uuid(2),
    cash = uuid(3);
  try {
    await db.exec(`
      create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      grant usage on schema public,auth to anon,authenticated;
    `);
    for (const file of (await readdir("supabase/migrations")).sort())
      if (file.endsWith(".sql"))
        await db.exec(await readFile("supabase/migrations/" + file, "utf8"));
    await db.query("insert into auth.users values ($1),($2)", [owner, other]);
    async function signIn(id: string) {
      await db.exec("reset role");
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
        id,
      ]);
      await db.exec("set role authenticated");
    }
    await signIn(other);
    await db.exec("select public.start_envelopes('MDL')");
    const foreign = (
      await db.query<{ id: string }>(
        "select id from public.envelope_rules order by sort_order limit 1",
      )
    ).rows[0].id;
    await signIn(owner);
    await db.exec(
      "select public.start_envelopes('MDL');select public.start_envelopes('EUR');",
    );
    const rules = (
      await db.query<{
        id: string;
        category_id: string;
        basis_points: number;
        currency: string;
      }>(`
      select r.id,r.category_id,r.basis_points,p.currency from public.envelope_rules r
      join public.envelope_plans p on p.id=r.plan_id order by p.currency desc,r.sort_order
    `)
    ).rows;
    const [src, a, b] = rules;
    const eur = rules.find((r) => r.currency === "EUR")!;
    await db.query(
      "insert into public.accounts(id,user_id,name,currency,opening_balance_minor,account_type) values($1,$2,'Cash','MDL',50000,'cash')",
      [cash, owner],
    );
    const incomeCategory = (
      await db.query<{ id: string }>(
        `
      insert into public.categories(user_id,name,kind) values($1,'Salariu test','income') returning id
    `,
        [owner],
      )
    ).rows[0].id;
    await db.query(
      `
      insert into public.transactions(user_id,account_id,category_id,kind,description,amount_minor,occurred_on)
      values($1,$2,$3,'income','Test funding',100000,(now() at time zone 'Europe/Chisinau')::date)
    `,
      [owner, cash, incomeCategory],
    );
    const funding = (
      await db.query<{ amount_minor: number }>(
        "select amount_minor from public.envelope_funding where rule_id=$1",
        [src.id],
      )
    ).rows[0];
    const available = Number(funding.amount_minor);
    const getTotals = async () =>
      (
        await db.query(`
      select id,basis_points,reconciliation_minor from public.envelope_rules order by id
    `)
      ).rows;
    const before = await getTotals();
    const move = (
      request: number,
      items: { id: string; amount_minor: number }[],
      expected = available,
      source = src.id,
    ) =>
      db.query<{ total: number }>(
        "select public.move_category_budget($1,$2,$3,$4::jsonb) as total",
        [source, uuid(request), expected, JSON.stringify(items)],
      );
    const items = [
      { id: a.id, amount_minor: 500 },
      { id: b.id, amount_minor: 1000 },
    ];
    await assert.rejects(move(10, [{ id: foreign, amount_minor: 10 }]), {
      code: "42501",
    });
    await assert.rejects(
      move(11, [items[0], { id: eur.id, amount_minor: 10 }]),
      { code: "42501" },
    );
    await assert.rejects(move(12, [items[0], items[0]]), { code: "22023" });
    await assert.rejects(move(19, [{ id: src.id, amount_minor: 10 }]), {
      code: "22023",
    });
    await assert.rejects(
      move(13, [{ id: a.id, amount_minor: available + 1 }]),
      { code: "22023" },
    );
    await assert.rejects(move(14, items, available + 1), { code: "40001" });
    assert.deepEqual(await getTotals(), before);
    assert.equal(Number((await move(15, items)).rows[0].total), 1500);
    assert.equal(
      Number((await move(15, [...items].reverse())).rows[0].total),
      1500,
    );
    await assert.rejects(move(15, [items[0]]), { code: "23505" });
    const after = (await getTotals()) as {
      id: string;
      basis_points: number;
      reconciliation_minor: number;
    }[];
    for (const row of after) {
      assert.equal(
        row.basis_points,
        rules.find((r) => r.id === row.id)!.basis_points,
      );
      assert.equal(
        Number(row.reconciliation_minor),
        row.id === src.id
          ? -1500
          : row.id === a.id
            ? 500
            : row.id === b.id
              ? 1000
              : 0,
      );
    }
    assert.equal(
      Number(
        (
          await move(
            16,
            [{ id: a.id, amount_minor: available - 1500 }],
            available - 1500,
          )
        ).rows[0].total,
      ),
      available - 1500,
    );
    assert.equal(
      (await db.query("select id from public.transactions")).rows.length,
      1,
    );
    assert.equal(
      Number(
        (
          await db.query<{ opening_balance_minor: number }>(
            "select opening_balance_minor from public.accounts where id=$1",
            [cash],
          )
        ).rows[0].opening_balance_minor,
      ),
      50000,
    );
    await signIn(other);
    await assert.rejects(move(18, items), { code: "42501" });
    await db.exec("reset role;set role anon");
    await assert.rejects(move(20, items), { code: "42501" });
  } finally {
    await db.close();
  }
});
