// Set expressions over A, B, C evaluated on Venn regions.
// Region r (0..7): bit 0 = in A, bit 1 = in B, bit 2 = in C. A mask is a set of regions (bit r).
import { pick, int, chance } from './rng.js';

export const NAMES = ['A', 'B', 'C'];
export const regions = (n) => Array.from({ length: 1 << n }, (_, r) => r);
export const fullMask = (n) => (1 << (1 << n)) - 1;

export const v = (name) => ({ op: 'var', name });
export const U = (a, b) => ({ op: 'cup', a, b });
export const I = (a, b) => ({ op: 'cap', a, b });
export const D = (a, b) => ({ op: 'minus', a, b });
export const Cm = (a) => ({ op: 'comp', a });

export function mask(e, n) {
  switch (e.op) {
    case 'var': { const bit = NAMES.indexOf(e.name); let m = 0; for (const r of regions(n)) if (r & (1 << bit)) m |= 1 << r; return m; }
    case 'cup': return mask(e.a, n) | mask(e.b, n);
    case 'cap': return mask(e.a, n) & mask(e.b, n);
    case 'minus': return mask(e.a, n) & ~mask(e.b, n) & fullMask(n);
    case 'comp': return ~mask(e.a, n) & fullMask(n);
    case 'empty': return 0;
    default: throw new Error(e.op);
  }
}

export function tex(e, top = true) {
  switch (e.op) {
    case 'var': return e.name;
    case 'empty': return '\\varnothing';
    case 'comp': return e.a.op === 'var' ? `${e.a.name}^c` : `(${tex(e.a, true)})^c`;
    default: {
      const sym = { cup: '\\cup', cap: '\\cap', minus: '-' }[e.op];
      const s = `${tex(e.a, false)} ${sym} ${tex(e.b, false)}`;
      return top ? s : `(${s})`;
    }
  }
}

export function vars(e, acc = new Set()) {
  if (e.op === 'var') acc.add(e.name);
  else { if (e.a) vars(e.a, acc); if (e.b) vars(e.b, acc); }
  return acc;
}

/** Random expression using the first n set names, about `depth` operations deep. */
export function randomExpr(n, depth = 2) {
  const names = NAMES.slice(0, n);
  if (depth <= 0) return chance(0.15) ? Cm(v(pick(names))) : v(pick(names));
  const op = pick(['cup', 'cap', 'minus', 'cup', 'cap', 'minus', 'comp']);
  if (op === 'comp') return Cm(randomExpr(n, depth - 1));
  const a = randomExpr(n, depth - 1 - (chance(0.5) ? 1 : 0));
  let b = randomExpr(n, depth - 1 - (chance(0.5) ? 1 : 0));
  if (tex(a) === tex(b)) b = v(names.find((x) => x !== tex(a)) || 'B');
  return { op, a, b };
}

/** A random expression whose mask is "interesting": not empty, not everything, uses all n sets. */
export function interestingExpr(n, depth = 2) {
  for (let i = 0; i < 200; i++) {
    const e = randomExpr(n, depth);
    const m = mask(e, n);
    if (m === 0 || m === fullMask(n)) continue;
    if (vars(e).size < n) continue;
    return e;
  }
  return n === 3 ? D(U(v('A'), v('B')), v('C')) : D(v('A'), v('B'));
}

/** Describe a region in words: "in A and C, not in B". */
export function regionWords(r, n) {
  const ins = [], outs = [];
  for (let b = 0; b < n; b++) (r & (1 << b) ? ins : outs).push(NAMES[b]);
  if (!ins.length) return `outside ${outs.join(', ')}`;
  return `in ${ins.join(' and ')}${outs.length ? `, not ${outs.join(' or ')}` : ''}`;
}
