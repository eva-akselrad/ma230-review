// Small random helpers used by every question generator.
export const int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const chance = (p) => Math.random() < p;
export const sign = () => (Math.random() < 0.5 ? -1 : 1);

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function sample(arr, k) {
  return shuffle(arr).slice(0, k);
}

/** A nonzero integer in [-m, m]. */
export const nonzero = (m) => { let x = 0; while (!x) x = int(-m, m); return x; };

/** Pick by weight: items is [[value, weight], ...]. */
export function weighted(items) {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = Math.random() * total;
  for (const [v, w] of items) { if ((r -= w) < 0) return v; }
  return items[items.length - 1][0];
}
