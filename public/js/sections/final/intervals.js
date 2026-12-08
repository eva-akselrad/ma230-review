// Final problem 10: set operations on intervals of real numbers.
// A set is a membership test; results are rebuilt by probing every endpoint and the gaps between them.
import { int, pick, chance, shuffle } from '../../core/rng.js';
import { mc, tf, $ } from '../../core/q.js';

/** Interval [lo, hi] with open/closed ends; lo may be -Infinity, hi may be Infinity. */
const iv = (lo, hi, lc, rc) => ({ lo, hi, lc: lc && lo > -Infinity, rc: rc && hi < Infinity });
const inIv = (I, x) => (x > I.lo || (I.lc && x === I.lo)) && (x < I.hi || (I.rc && x === I.hi));

function ivTex(I) {
  if (I.lo === I.hi) return `\\{${I.lo}\\}`;
  const l = I.lo === -Infinity ? '(-\\infty' : `${I.lc ? '[' : '('}${I.lo}`;
  const r = I.hi === Infinity ? '\\infty)' : `${I.hi}${I.rc ? ']' : ')'}`;
  return `${l}, ${r}`;
}
const builder = (name, I) => {
  const parts = [];
  if (I.lo > -Infinity) parts.push(`${I.lo} ${I.lc ? '\\le' : '<'} x`);
  if (I.hi < Infinity) parts.push(`${parts.length ? '' : 'x '}${I.hi < Infinity ? `${I.rc ? '\\le' : '<'} ${I.hi}` : ''}`);
  return `${name} = \\{x \\in \\mathbb{R} \\mid ${parts.join(' ')}\\}`;
};

/**
 * Rebuild a union of intervals from a membership function. The line is cut at every endpoint into
 * points and open gaps; membership is constant on each piece, so one probe per piece is enough.
 */
function rebuild(has, points) {
  const ps = [...new Set(points)].sort((a, b) => a - b);
  const pieces = [{ gap: true, lo: -Infinity, x: ps[0] - 1 }];
  ps.forEach((p, i) => {
    pieces.push({ gap: false, lo: p, x: p });
    const hi = i + 1 < ps.length ? ps[i + 1] : Infinity;
    pieces.push({ gap: true, lo: p, x: hi === Infinity ? p + 1 : (p + hi) / 2 });
  });
  const out = [];
  let cur = null;
  for (const pc of pieces) {
    const on = has(pc.x);
    if (on && !cur) cur = { lo: pc.lo, lc: !pc.gap };
    if (!on && cur) {
      // A gap that is off closes at the point before it (which was on); a point that is off closes open.
      out.push(pc.gap ? iv(cur.lo, pc.lo, cur.lc, true) : iv(cur.lo, pc.lo, cur.lc, false));
      cur = null;
    }
  }
  if (cur) out.push(iv(cur.lo, Infinity, cur.lc, false));
  return out;
}
const setTex = (parts) => (parts.length ? parts.map(ivTex).join(' \\cup ') : '\\varnothing');

function randomInterval() {
  const a = int(-6, 5), len = int(1, 6);
  const kind = pick(['oo', 'cc', 'co', 'oc', 'cc', 'oc']);
  return iv(a, a + len, kind[0] === 'c', kind[1] === 'c');
}

const OPS = [
  { t: 'A \\cup B', f: (A, B) => (x) => inIv(A, x) || inIv(B, x) },
  { t: 'A \\cap B', f: (A, B) => (x) => inIv(A, x) && inIv(B, x) },
  { t: 'A - B', f: (A, B) => (x) => inIv(A, x) && !inIv(B, x) },
  { t: 'B - A', f: (A, B) => (x) => inIv(B, x) && !inIv(A, x) },
  { t: 'A^c', f: (A) => (x) => !inIv(A, x) },
  { t: '(A \\cap B)^c', f: (A, B) => (x) => !(inIv(A, x) && inIv(B, x)) },
  { t: 'A^c \\cap B^c', f: (A, B) => (x) => !inIv(A, x) && !inIv(B, x) },
];

/** Same set with one bracket flipped: the classic mistake. */
function flipBracket(parts) {
  if (!parts.length) return null;
  const c = parts.map((p) => ({ ...p }));
  const i = int(0, c.length - 1);
  const p = c[i];
  if (chance(0.5) && p.lo > -Infinity) p.lc = !p.lc; else if (p.hi < Infinity) p.rc = !p.rc; else if (p.lo > -Infinity) p.lc = !p.lc; else return null;
  return c;
}

function compute() {
  const sheet = chance(0.25);
  const A = sheet ? iv(-3, 0, true, true) : randomInterval();
  const B = sheet ? iv(-1, 2, false, false) : randomInterval();
  const op = pick(OPS);
  const pts = [A.lo, A.hi, B.lo, B.hi];
  const ans = rebuild(op.f(A, B), pts);
  const wrong = [];
  for (let i = 0; i < 6; i++) { const w = flipBracket(ans); if (w) wrong.push(setTex(w)); }
  OPS.filter((o) => o !== op).forEach((o) => wrong.push(setTex(rebuild(o.f(A, B), pts))));
  return mc({
    prompt: `In $\\mathbb{R}$, let $${builder('A', A)}$ and $${builder('B', B)}$, so $A = ${ivTex(A)}$ and $B = ${ivTex(B)}$. Find $${op.t}$.`,
    answer: $(setTex(ans)), wrong: shuffle([...new Set(wrong)]).map($),
    explain: `Draw both on a number line and keep the part that matches $${op.t}$: $${setTex(ans)}$. Watch the endpoints: a square bracket means the endpoint is included, a round one means it isn't.${sheet ? ' (These are the sheet\'s $A$ and $B$.)' : ''}`,
  });
}

function member() {
  const A = randomInterval(), B = randomInterval();
  const op = pick(OPS);
  const cands = [A.lo, A.hi, B.lo, B.hi, A.lo + 0.5, B.hi - 0.5];
  const x = pick(cands);
  const truth = op.f(A, B)(x);
  return tf({
    prompt: `$A = ${ivTex(A)}$, $B = ${ivTex(B)}$. Is $${x} \\in ${op.t}$?`,
    truth, labels: ['Yes', 'No'],
    explain: `$${x} \\in A$: ${inIv(A, x) ? 'yes' : 'no'}. $${x} \\in B$: ${inIv(B, x) ? 'yes' : 'no'}. So $${x}$ ${truth ? 'is' : 'is not'} in $${op.t}$. Endpoints are where brackets matter.`,
  });
}

function disjointC() {
  // The sheet's C = (6, 8] is far from A: A ∪ C and A ∩ C
  
  const qs = [
    { t: 'A \\cup C', ans: '[-3, 0] \\cup (6, 8]', w: ['[-3, 8]', '[-3, 0] \\cup [6, 8]', '(-3, 8]'] },
    { t: 'A \\cap C', ans: '\\varnothing', w: ['[0, 6]', '(0, 6)', '\\{0\\}'] },
    { t: 'A - C', ans: '[-3, 0]', w: ['\\varnothing', '[-3, 0) ', '(6, 8]'] },
    { t: 'A^c', ans: '(-\\infty, -3) \\cup (0, \\infty)', w: ['(-\\infty, -3] \\cup [0, \\infty)', '(-3, 0)', '(-\\infty, -3) \\cup [0, \\infty)'] },
  ];
  const q = pick(qs);
  return mc({
    prompt: `$A = \\{x \\in \\mathbb{R} \\mid -3 \\le x \\le 0\\}$ and $C = \\{x \\in \\mathbb{R} \\mid 6 < x \\le 8\\}$. Find $${q.t}$.`,
    answer: $(q.ans), wrong: q.w.map($),
    explain: `$A = [-3, 0]$ and $C = (6, 8]$ don't overlap. $${q.t} = ${q.ans}$.${q.t === 'A^c' ? ' The complement flips each bracket: an included endpoint of $A$ is excluded from $A^c$.' : ''}`,
  });
}

export default {
  id: 'intervals',
  title: 'Sets of real numbers',
  group: 'Sets & functions',
  sheet: [10],
  blurb: 'Union, intersection, difference and complement of intervals, brackets and all.',
  kinds: {
    compute: { label: 'Compute the set', gen: compute },
    member: { label: 'Is it in the set?', gen: member },
    disjointC: { label: 'The sheet\'s A and C', gen: disjointC },
  },
};
