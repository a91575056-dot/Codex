type Point = { clientX: number; clientY: number };
export type SwipeStart = Point & { at: number };

export function beginContentSwipe(
  touch: Point,
  now: number,
  viewport: number,
  target: EventTarget | null,
): SwipeStart | null {
  // Leave iOS's edge navigation and the application's menu gesture alone.
  if (touch.clientX < 44 || touch.clientX > viewport - 44) return null;
  if (
    typeof Element !== "undefined" &&
    target instanceof Element &&
    target.closest(
      "a,button,input,select,textarea,summary,[contenteditable],[data-no-swipe]",
    )
  )
    return null;
  return { clientX: touch.clientX, clientY: touch.clientY, at: now };
}
export function finishContentSwipe(
  start: SwipeStart | null,
  end: Point,
  now: number,
): "left" | "right" | null {
  if (!start || now - start.at > 700) return null;
  const dx = end.clientX - start.clientX,
    dy = end.clientY - start.clientY;
  if (Math.abs(dx) < 58 || Math.abs(dx) < Math.abs(dy) * 1.75) return null;
  return dx < 0 ? "left" : "right";
}

export function qualifySheetPull(
  start: SwipeStart | null,
  end: Point,
  now: number,
) {
  if (!start) return false;
  const dx = Math.abs(end.clientX - start.clientX);
  const dy = end.clientY - start.clientY;
  const elapsed = now - start.at;
  return dy > dx * 1.6 && (dy >= 112 || (dy >= 64 && elapsed <= 300));
}

export function adjacentSection(
  index: number,
  count: number,
  direction: "left" | "right",
) {
  const next = index + (direction === "left" ? 1 : -1);
  return index >= 0 && index < count && next >= 0 && next < count ? next : null;
}
