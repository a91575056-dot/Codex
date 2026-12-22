import test from "node:test";
import assert from "node:assert/strict";
import { fresh, backup, readBackup } from "../src/v13/game.ts";
import { openGameSave, SAVE_KEY } from "../src/v13/save-store.ts";

const stamp = 1797935000000;
function state(cash = 480, sold = 8, stampAt = stamp) {
  return { ...fresh(), stamp: stampAt, stage: 1, cash, sold };
}
function storage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}
test("an existing V13 game keeps its cash, stage, sold count and its key at reload", () => {
  const g = state(),
    disk = storage({ [SAVE_KEY]: JSON.stringify(g) });
  const session = openGameSave(disk);
  assert.deepEqual(session.state, g);
  assert.equal(session.save(state(480, 9, stamp + 900)), true);
  assert.equal(openGameSave(disk).state.sold, 9);
});
test("checkpoint restores only when the primary is damaged, without losing damaged data", () => {
  const disk = storage({
    [SAVE_KEY]: "{broken",
    [SAVE_KEY + ".lastGood"]: JSON.stringify(state(462)),
  });
  const session = openGameSave(disk);
  assert.equal(session.status, "recovered");
  assert.equal(session.state.cash, 462);
  assert.equal(session.save(session.state), true);
  assert.equal(disk.getItem(SAVE_KEY + ".backup"), "{broken");
  assert.equal(openGameSave(disk).state.cash, 462);
});
test("malformed saves are never overwritten automatically", () => {
  const disk = storage({ [SAVE_KEY]: "{bad" });
  const session = openGameSave(disk);
  assert.equal(session.status, "damaged");
  assert.equal(session.save(state()), false);
  assert.equal(disk.getItem(SAVE_KEY), "{bad");
});
test("a stale tab cannot overwrite newer progress", () => {
  const disk = storage({ [SAVE_KEY]: JSON.stringify(state()) });
  const one = openGameSave(disk),
    two = openGameSave(disk);
  assert.equal(one.save(state(660, 11, stamp + 500)), true);
  assert.equal(two.save(state(200, 9, stamp + 600)), false);
  assert.equal(two.status, "conflict");
  assert.equal(openGameSave(disk).state.cash, 660);
});
test("V13 JSON import on a separate address keeps exact data and previous save", () => {
  const disk = storage({ [SAVE_KEY]: JSON.stringify(state(120)) });
  const session = openGameSave(disk);
  const fromOtherOrigin = readBackup(backup(state()), stamp + 1000);
  assert.equal(session.replace(fromOtherOrigin), true);
  assert.deepEqual(openGameSave(disk).state, fromOtherOrigin);
  assert.equal(JSON.parse(disk.getItem(SAVE_KEY + ".previous")!).cash, 120);
});
test("disabled storage does not crash the game", () => {
  const session = openGameSave(null);
  assert.equal(session.status, "blocked");
  assert.equal(session.save(state()), false);
});
test("an invalid in-memory state leaves the disk save intact", () => {
  const g = state(),
    disk = storage({ [SAVE_KEY]: JSON.stringify(g) });
  const session = openGameSave(disk);
  assert.equal(session.save({ ...g, cash: -1 }), false);
  assert.deepEqual(openGameSave(disk).state, g);
});
