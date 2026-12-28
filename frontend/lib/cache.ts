// What the server answered, kept in memory while this tab is open. A page that was open
// before shows its last data at once, and gets the new data a moment later. Reloading the
// browser page, logging out and saving something empty it.

// Older data is not shown any more.
const MAX_AGE = 5 * 60_000;
// Data this new is not asked for again. Several parts of a page need the same list.
const FRESH = 10_000;
const MAX_ENTRIES = 100;

type Entry = { text: string; at: number };

const entries = new Map<string, Entry>();
const running = new Map<string, Promise<string>>();
const listeners = new Set<() => void>();

// An answer to a question from before the last clearCache() is not kept.
let generation = 0;

export function clearCache() {
  generation++;
  entries.clear();
  running.clear();
}

// Calls back when newer data has replaced data that was given out before.
export function onCacheChanged(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function fetchOnce(key: string, load: () => Promise<string>): Promise<string> {
  const same = running.get(key);
  if (same) return same;

  const startedIn = generation;

  const answer = load()
    .then((text) => {
      if (startedIn !== generation) return text;

      const before = entries.get(key);
      // Delete first: a Map keeps the order, so the oldest entry is always the first.
      entries.delete(key);
      entries.set(key, { text, at: Date.now() });
      if (entries.size > MAX_ENTRIES) entries.delete(entries.keys().next().value!);

      if (before && before.text !== text) listeners.forEach((listener) => listener());
      return text;
    })
    .finally(() => {
      if (running.get(key) === answer) running.delete(key);
    });

  running.set(key, answer);
  return answer;
}

export async function cached(key: string, load: () => Promise<string>): Promise<string> {
  const entry = entries.get(key);
  const age = entry ? Date.now() - entry.at : Infinity;

  if (!entry || age > MAX_AGE) return fetchOnce(key, load);

  if (age > FRESH) {
    // The old data stays when this fails.
    fetchOnce(key, load).catch(() => {});
  }

  return entry.text;
}
