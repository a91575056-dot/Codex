import test from "node:test";
import assert from "node:assert/strict";
import { ledgerDate, ledgerDays } from "../../src/lib/ledger-days";

test("ledger groups days without changing row order or mutating the source", () => {
  const rows = [
    { day: "2026-12-21", id: "a" },
    { day: "2026-12-21", id: "b" },
    { day: "2026-12-20", id: "c" },
  ];
  assert.deepEqual(
    ledgerDays(rows, (r) => r.day),
    [
      { day: "2026-12-21", rows: rows.slice(0, 2) },
      { day: "2026-12-20", rows: rows.slice(2) },
    ],
  );
  assert.deepEqual(
    ledgerDays(rows, (r) => r.day, false),
    [{ day: "", rows }],
  );
  assert.deepEqual(
    ledgerDays([], () => ""),
    [],
  );
  assert.equal(ledgerDate("2026-12-21"), "21 decembrie 2026");
});
