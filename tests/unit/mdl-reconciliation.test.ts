import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { splitIncome, type EnvelopeRule } from "../../src/lib/envelopes";

test("one authorized MDL correction preserves history and matches the preview", async () => {
  const db = new PGlite();
  const owner = "00000000-0000-4000-8000-000000000001";
  const other = "00000000-0000-4000-8000-000000000002";
  const cash = "00000000-0000-4000-8000-000000000011";
  const card = "00000000-0000-4000-8000-000000000012";
  const loan = "00000000-0000-4000-8000-000000000013";
  try {
    await db.exec(`
      create role anon; create role authenticated; create schema auth;
      create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      grant usage on schema public,auth to anon,authenticated;
    `);
    for (const file of (await readdir("supabase/migrations")).sort()) {
      if (file.endsWith(".sql"))
        await db.exec(await readFile("supabase/migrations/" + file, "utf8"));
    }
    await db.query("insert into auth.users values ($1),($2)", [owner, other]);
    await db.query(
      "insert into public.mdl_reconciliation_permissions values ($1)",
      [owner],
    );
    await db.query(
      `
      insert into public.accounts (id,user_id,name,currency,account_type,opening_balance_minor)
      values ($1,$3,'Cash','MDL','cash',30000),($2,$3,'Card','MDL','card',900000)
    `,
      [cash, card, owner],
    );
    const signIn = async (user: string) => {
      await db.exec("reset role");
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
        user,
      ]);
      await db.exec("set role authenticated");
    };
    await signIn(owner);
    await db.exec("select public.start_envelopes('MDL')");
    await db.exec("reset role");
    const rules = (
      await db.query<EnvelopeRule>(
        "select * from public.envelope_rules order by sort_order",
      )
    ).rows;
    // Exercise rounding and an existing negative envelope.
    await db.exec(
      "begin; update public.envelope_rules set basis_points=basis_points+1 where sort_order=0; update public.envelope_rules set basis_points=basis_points-1 where sort_order=1; commit;",
    );
    rules[0].basis_points++;
    rules[1].basis_points--;
    await db.query(
      `
      insert into public.transactions(user_id,account_id,category_id,kind,description,amount_minor,occurred_on)
      values ($1,$2,$3,'expense','Existing expense',50000,(now() at time zone 'Europe/Chisinau')::date)
    `,
      [owner, cash, rules[0].category_id],
    );
    await db.query(
      `
      insert into public.transfers(user_id,from_account_id,to_account_id,amount_minor,occurred_on)
      values ($1,$2,$3,8000,(now() at time zone 'Europe/Chisinau')::date)
    `,
      [owner, card, cash],
    );
    await db.query(
      `
      insert into public.loans(id,user_id,account_id,currency,direction,person,amount_minor,occurred_on,opening_loan,settled_on,settled_account_id)
      values ($1,$2,$3,'MDL','lent','Ana',2000,(now() at time zone 'Europe/Chisinau')::date,true,(now() at time zone 'Europe/Chisinau')::date,$4)
    `,
      [loan, owner, cash, card],
    );
    const selectHistory = async () =>
      Promise.all(
        ["transactions", "transfers", "loans", "envelope_funding"].map(
          async (table) =>
            (await db.query(`select * from public.${table}`)).rows,
        ),
      );
    const history = await selectHistory();
    const percentages = Object.fromEntries(
      rules.map((r) => [r.id, r.basis_points]),
    );
    const apply = (expectedCash = -12000) =>
      db.query("select public.reconcile_mdl($1,$2,$3,$4,$5)", [
        cash,
        card,
        expectedCash,
        894000,
        JSON.stringify(percentages),
      ]);

    await signIn(other);
    await assert.rejects(apply(), /Autentificare/);
    await signIn(owner);
    await assert.rejects(apply(30000), /Datele s-au schimbat/);
    await apply();
    await assert.rejects(apply(), /nu este disponibilă/);
    await assert.rejects(
      db.query("update public.accounts set reconciliation_minor=0"),
      /permission denied/,
    );
    assert.deepEqual(await selectHistory(), history);
    const accounts = (
      await db.query<{ id: string; opening: number; adjustment: number }>(
        "select id, opening_balance_minor::int opening, reconciliation_minor::int adjustment from public.accounts where id in ($1,$2) order by id",
        [cash, card],
      )
    ).rows;
    assert.deepEqual(accounts, [
      { id: cash, opening: 30000, adjustment: 12000 },
      { id: card, opening: 900000, adjustment: 457500 },
    ]);
    const shares = splitIncome(1351500, rules);
    const adjusted = (
      await db.query<{ id: string; basis_points: number; adjustment: number }>(
        "select id, basis_points, reconciliation_minor::int adjustment from public.envelope_rules order by sort_order",
      )
    ).rows;
    const available = adjusted.map((row, i) => {
      assert.equal(row.basis_points, rules[i].basis_points);
      const amount = row.adjustment - (i === 0 ? 50000 : 0);
      assert.equal(amount, shares[row.id]);
      assert.ok(amount >= 0);
      return amount;
    });
    assert.equal(
      available.reduce((sum, amount) => sum + amount, 0),
      1351500,
    );
  } finally {
    await db.close();
  }
});
