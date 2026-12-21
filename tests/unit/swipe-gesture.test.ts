import test from "node:test";
import assert from "node:assert/strict";
import {
  beginContentSwipe,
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
