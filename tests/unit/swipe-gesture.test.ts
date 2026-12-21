import test from "node:test";
import assert from "node:assert/strict";
import {
  beginContentSwipe,
  dragAxis,
  releaseDrag,
  dragWithResistance,
  qualifySheetPull,
  adjacentSection,
  finishContentSwipe,
} from "../../src/lib/swipe-gesture";

test("only fast horizontal swipes away from the edges qualify", () => {
  assert.equal(
    beginContentSwipe({ clientX: 17, clientY: 40 }, 0, 390, null),
    null,
  );
  assert.equal(
    beginContentSwipe({ clientX: 380, clientY: 40 }, 0, 390, null),
    null,
  );
  const s = beginContentSwipe({ clientX: 180, clientY: 100 }, 0, 390, null);
  assert(s);
  assert.equal(
    finishContentSwipe(s, { clientX: 75, clientY: 104 }, 160),
    "left",
  );
  assert.equal(
    finishContentSwipe(s, { clientX: 290, clientY: 102 }, 160),
    "right",
  );
  assert.equal(finishContentSwipe(s, { clientX: 85, clientY: 230 }, 180), null);
  assert.equal(
    finishContentSwipe(s, { clientX: 145, clientY: 101 }, 130),
    null,
  );
  assert.equal(finishContentSwipe(s, { clientX: 82, clientY: 106 }, 900), null);
});

test("dragging a sheet down deliberately dismisses it, but diagonal and short scrolls do not", () => {
  const p = { clientX: 160, clientY: 220, at: 0 };
  assert.equal(qualifySheetPull(p, { clientX: 162, clientY: 290 }, 200), true);
  assert.equal(qualifySheetPull(p, { clientX: 164, clientY: 344 }, 450), true);
  assert.equal(qualifySheetPull(p, { clientX: 239, clientY: 310 }, 180), false);
  assert.equal(qualifySheetPull(p, { clientX: 163, clientY: 273 }, 100), false);
  assert.equal(qualifySheetPull(p, { clientX: 161, clientY: 290 }, 420), false);
});
test("dock moves to its neighbor without wrapping or changing tab from a secondary screen", () => {
  assert.equal(adjacentSection(0, 5, "left"), 1);
  assert.equal(adjacentSection(3, 5, "left"), 4);
  assert.equal(adjacentSection(3, 5, "right"), 2);
  assert.equal(adjacentSection(4, 5, "left"), null);
  assert.equal(adjacentSection(0, 5, "right"), null);
  assert.equal(adjacentSection(-1, 5, "left"), null);
});

test("follow the correct drag axis, allow deliberate slow swipes and cancel short ones", () => {
  const start = { clientX: 170, clientY: 300, at: 0, axis: null, finger: 0 };
  assert.equal(dragAxis(start, { clientX: 176, clientY: 304 }, null), null);
  assert.equal(dragAxis(start, { clientX: 157, clientY: 303 }, null), "x");
  assert.equal(dragAxis(start, { clientX: 160, clientY: 319 }, null), "y");
  assert.equal(
    releaseDrag(start, { clientX: 118, clientY: 302 }, 1400),
    "left",
  );
  assert.equal(releaseDrag(start, { clientX: 137, clientY: 301 }, 100), "left");
  assert.equal(releaseDrag(start, { clientX: 141, clientY: 300 }, 100), null);
  assert.equal(
    releaseDrag({ ...start, axis: "y" }, { clientX: 70, clientY: 300 }, 100),
    null,
  );
  assert.equal(dragWithResistance(-75, -144, 0), -75);
  assert.equal(dragWithResistance(-244, -144, 0), -158);
  assert.equal(dragWithResistance(60, -144, 0), 13.2);
});
