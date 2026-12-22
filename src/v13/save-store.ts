import { load, type Game } from "./game";

export const SAVE_KEY = "miez.tycoon.13";
export type SaveStatus =
  | "new"
  | "ready"
  | "recovered"
  | "blocked"
  | "conflict"
  | "damaged"
  | "invalid";

function parse(raw: string | null): Game | null {
  if (!raw || raw.length > 65536) return null;
  const game = load(raw);
  return game.stamp > 0 ? game : null;
}

// Keep the exact V13 key and data shape. A second origin cannot see this storage.
export function openGameSave(
  storage: Pick<Storage, "getItem" | "setItem"> | null,
) {
  let seen: string | null = null;
  let good: string | null = null;
  let shouldRestore = false;
  let status: SaveStatus = "new";
  let state = load(null);
  try {
    if (!storage) throw Error("storage");
    seen = storage.getItem(SAVE_KEY);
    const primary = parse(seen);
    if (primary) {
      good = seen;
      state = primary;
      status = "ready";
    } else {
      const fallback = [
        storage.getItem(SAVE_KEY + ".lastGood"),
        storage.getItem(SAVE_KEY + ".previous"),
      ]
        .map((raw) => ({ raw, state: parse(raw) }))
        .filter((x) => x.state)
        .sort((a, b) => b.state!.stamp - a.state!.stamp)[0];
      if (fallback?.state) {
        status = "recovered";
        state = fallback.state;
        good = fallback.raw;
        shouldRestore = true;
      } else status = seen ? "damaged" : "new";
    }
  } catch {
    status = "blocked";
  }
  function protectDamaged() {
    try {
      if (
        storage &&
        seen &&
        !parse(seen) &&
        !storage.getItem(SAVE_KEY + ".backup")
      )
        storage.setItem(SAVE_KEY + ".backup", seen);
    } catch {}
  }
  function persist(game: Game, replace = false): boolean {
    try {
      if (!storage) throw Error("storage");
      const onDisk = storage.getItem(SAVE_KEY);
      if (onDisk !== seen) {
        status = "conflict";
        return false;
      }
      if (status === "damaged" && !replace) return false;
      if (status === "conflict") return false;
      const raw = JSON.stringify(game);
      if (!parse(raw)) {
        status = "invalid";
        return false;
      }
      if (raw === seen && !replace) return true;
      if (replace) {
        if (good) storage.setItem(SAVE_KEY + ".previous", good);
        protectDamaged();
        // Refresh the checkpoint only after the primary write succeeds.
      } else if (shouldRestore) protectDamaged();
      else if (good) {
        // Checkpoint the previous valid save; failure here must not prevent primary writes.
        try {
          storage.setItem(SAVE_KEY + ".lastGood", good);
        } catch {}
      }
      storage.setItem(SAVE_KEY, raw);
      seen = good = raw;
      if (replace) {
        try {
          storage.setItem(SAVE_KEY + ".lastGood", raw);
        } catch {}
      }
      shouldRestore = false;
      if (status !== "recovered" || replace) status = "ready";
      return true;
    } catch {
      status = "blocked";
      return false;
    }
  }
  return {
    state,
    save: (game: Game) => persist(game),
    replace: (game: Game) => persist(game, true),
    get status() {
      return status;
    },
  };
}
