// Sheet problem 13: reflexive, symmetric, transitive.
import { int, pick, chance, shuffle, sample } from '../core/rng.js';
import { mc, multi, num, $ } from '../core/q.js';

// Relations on Z (or Z+), defined by a predicate. Properties are checked on a window of integers,
// which is enough to find the counterexamples these simple relations have.
const ZREL = [
  { d: 'm - n \\text{ is odd}', p: (m, n) => Math.abs(m - n) % 2 === 1 },
  { d: 'm - n \\text{ is even}', p: (m, n) => (m - n) % 2 === 0 },
  { d: 'm \\le n', p: (m, n) => m <= n },
  { d: 'm < n', p: (m, n) => m < n },
  { d: 'mn > 0', p: (m, n) => m * n > 0 },
  { d: 'mn \\ge 0', p: (m, n) => m * n >= 0 },
  { d: '|m - n| \\le 1', p: (m, n) => Math.abs(m - n) <= 1 },
  { d: 'm \\ne n', p: (m, n) => m !== n },
  { d: '3 \\mid (m - n)', p: (m, n) => (m - n) % 3 === 0 },
  { d: 'm + n \\text{ is even}', p: (m, n) => (m + n) % 2 === 0 },
  { d: 'm + n \\text{ is odd}', p: (m, n) => Math.abs(m + n) % 2 === 1 },
  { d: 'm^2 = n^2', p: (m, n) => m * m === n * n },
  { d: 'm = n^2', p: (m, n) => m === n * n },
  { d: 'm \\mid n', p: (m, n) => n % m === 0, pos: true },
  { d: 'm + n = 0', p: (m, n) => m + n === 0 },
  { d: 'm - n \\le 2', p: (m, n) => m - n <= 2 },
  { d: 'm \\cdot n \\text{ is even}', p: (m, n) => (m * n) % 2 === 0 },
];

function window(rel) { return rel.pos ? Array.from({ length: 12 }, (_, i) => i + 1) : Array.from({ length: 13 }, (_, i) => i - 6); }

function check(rel, W = window(rel)) {
  const R = rel.p;
  const refl = W.find((m) => !R(m, m));
  let sym = null, trans = null;
  for (const m of W) for (const n of W) if (!sym && R(m, n) && !R(n, m)) sym = [m, n];
  outer: for (const m of W) for (const n of W) if (R(m, n)) for (const k of W) if (R(n, k) && !R(m, k)) { trans = [m, n, k]; break outer; }
  return { refl: refl === undefined, sym: !sym, trans: !trans, reflBad: refl, symBad: sym, transBad: trans };
}

function explainProps(c, show) {
  return [
    c.refl ? '**Reflexive:** every $m$ relates to itself.' : `**Not reflexive:** $${c.reflBad}\\,R\\,${c.reflBad}$ fails.`,
    c.sym ? '**Symmetric:** the condition reads the same with $m$ and $n$ swapped.' : `**Not symmetric:** $${show(c.symBad[0])}\\,R\\,${show(c.symBad[1])}$ but not $${show(c.symBad[1])}\\,R\\,${show(c.symBad[0])}$.`,
    c.trans ? '**Transitive:** if $m\\,R\\,n$ and $n\\,R\\,p$ then $m\\,R\\,p$.' : `**Not transitive:** $${show(c.transBad[0])}\\,R\\,${show(c.transBad[1])}$ and $${show(c.transBad[1])}\\,R\\,${show(c.transBad[2])}$, but not $${show(c.transBad[0])}\\,R\\,${show(c.transBad[2])}$.`,
  ].join('\n\n');
}

function onZ() {
  const sheet = chance(0.2);
  const rel = sheet ? ZREL[0] : pick(ZREL);
  const c = check(rel);
  return multi({
    prompt: `Define $R$ on $\\mathbb{Z}${rel.pos ? '^+' : ''}$ by $m\\,R\\,n \\iff ${rel.d}$. Which properties does $R$ have? Select all that apply.`,
    options: [{ text: 'Reflexive', ok: c.refl }, { text: 'Symmetric', ok: c.sym }, { text: 'Transitive', ok: c.trans }],
    keepOrder: true,
    explain: explainProps(c, (x) => x) + (rel === ZREL[0] ? '\n\nThis is sheet problem 13: symmetric only. ($m - m = 0$ is even; odd − odd sums to even.)' : ''),
  });
}

function finite() {
  const X = [1, 2, 3, 4].slice(0, pick([3, 4, 4]));
  let pairs = [];
  for (const a of X) for (const b of X) if (chance(0.35)) pairs.push([a, b]);
  // nudge toward interesting cases
  if (chance(0.3)) X.forEach((a) => pairs.push([a, a]));
  if (chance(0.3)) pairs = pairs.concat(pairs.map(([a, b]) => [b, a]));
  const key = (p) => `${p[0]},${p[1]}`;
  pairs = [...new Map(pairs.map((p) => [key(p), p])).values()].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  if (!pairs.length) pairs = [[1, 2]];
  const set = new Set(pairs.map(key));
  const rel = { p: (m, n) => set.has(`${m},${n}`) };
  const c = check(rel, X);
  return multi({
    prompt: `On $A = \\{${X.join(', ')}\\}$, let $$R = \\{${pairs.map(([a, b]) => `(${a}, ${b})`).join(', ')}\\}.$$ Which properties does $R$ have?`,
    options: [{ text: 'Reflexive', ok: c.refl }, { text: 'Symmetric', ok: c.sym }, { text: 'Transitive', ok: c.trans }],
    keepOrder: true,
    explain: explainProps(c, (x) => x).replace('every $m$ relates to itself.', `every $(a, a)$ for $a \\in A$ is listed.`),
  });
}

function counterexample() {
  const candidates = ZREL.filter((r) => !check(r).trans);
  const rel = pick(candidates);
  const W = window(rel);
  const triples = [], bad = [];
  for (let t = 0; t < 400 && (triples.length < 1 || bad.length < 6); t++) {
    const m = pick(W), n = pick(W), k = pick(W);
    const R = rel.p;
    if (R(m, n) && R(n, k) && !R(m, k)) triples.push([m, n, k]);
    else bad.push([m, n, k]);
  }
  const ans = triples[0] || check(rel).transBad;
  const fmt = ([m, n, k]) => `$m = ${m},\\ n = ${n},\\ p = ${k}$`;
  return mc({
    prompt: `$m\\,R\\,n \\iff ${rel.d}$ on $\\mathbb{Z}${rel.pos ? '^+' : ''}$. Which choice shows $R$ is **not transitive** ($m\\,R\\,n$ and $n\\,R\\,p$ but not $m\\,R\\,p$)?`,
    answer: fmt(ans), wrong: bad.map(fmt),
    explain: `With ${fmt(ans)}: $${ans[0]}\\,R\\,${ans[1]}$ ✓ and $${ans[1]}\\,R\\,${ans[2]}$ ✓, but $${ans[0]}\\,R\\,${ans[2]}$ fails. For the others, one of the first two relations fails or the conclusion holds.`,
  });
}

function closure() {
  const n = int(3, 6);
  const X = Array.from({ length: n }, (_, i) => i + 1);
  const pairs = [];
  for (const a of X) for (const b of X) if (a !== b && chance(0.25)) pairs.push([a, b]);
  if (!pairs.length) pairs.push([1, 2]);
  const kind = pick(['refl', 'sym']);
  const set = new Set(pairs.map(([a, b]) => `${a},${b}`));
  const need = kind === 'refl' ? n : pairs.filter(([a, b]) => !set.has(`${b},${a}`)).length;
  return num({
    prompt: `On $\\{1, \\dots, ${n}\\}$, $R = \\{${pairs.map(([a, b]) => `(${a}, ${b})`).join(', ')}\\}$. What is the fewest number of pairs you must add to make $R$ ${kind === 'refl' ? 'reflexive' : 'symmetric'}?`,
    answer: need,
    explain: kind === 'refl' ? `Add every $(a, a)$: none are there yet, so ${n} pairs.` : `For each $(a, b)$ without its reverse, add $(b, a)$: ${need} pair${need === 1 ? '' : 's'}.`,
  });
}

function concept() {
  const c = pick([
    { q: 'To show $R$ is **not** reflexive you need:', a: 'One element $x$ with $x\\,R\\,x$ false.', w: ['Every $x$ with $x\\,R\\,x$ false.', 'A pair $x\\,R\\,y$ with $y\\,R\\,x$ false.', 'Elements $x \\ne y$ with $x\\,R\\,y$.'], e: 'Reflexive is a "for all"; one failure breaks it.' },
    { q: 'An empty relation $R = \\varnothing$ on $\\{1,2,3\\}$ is:', a: 'Symmetric and transitive, but not reflexive.', w: ['Reflexive, symmetric and transitive.', 'None of the three.', 'Only reflexive.'], e: 'Symmetric and transitive are "if … then" statements whose "if" never happens, so they hold vacuously. Reflexive needs $(1,1)$, which is missing.' },
    { q: 'For $m\\,R\\,n \\iff m - n$ is odd, why is $R$ symmetric?', a: 'If $m - n$ is odd then $n - m = -(m - n)$ is odd too.', w: ['Because $m - m = 0$.', 'Because odd + odd = even.', 'Because every integer is odd or even.'], e: 'The negative of an odd number is odd.' },
    { q: 'For $m\\,R\\,n \\iff m - n$ is odd, why is $R$ not transitive?', a: '$m - n$ and $n - p$ odd makes $m - p = (m - n) + (n - p)$ even.', w: ['Because $0$ is even.', 'Because $m - n \\ne n - m$.', 'It is transitive.'], e: 'Odd + odd = even. E.g. $1\\,R\\,0$, $0\\,R\\,1$, but $1 - 1 = 0$ is not odd.' },
  ]);
  return mc({ prompt: c.q, answer: c.a, wrong: c.w, explain: c.e });
}

export default {
  id: 'relations',
  title: 'Relation properties',
  chapter: 6,
  sheet: [13],
  blurb: 'Reflexive, symmetric, transitive on ℤ and on small finite sets, with counterexamples.',
  kinds: {
    onZ: { label: 'Relations on ℤ', gen: onZ },
    finite: { label: 'Relations as pairs', gen: finite },
    counterexample: { label: 'Break transitivity', gen: counterexample },
    closure: { label: 'Fix it with fewest pairs', gen: closure },
    concept: { label: 'Why it holds or fails', gen: concept },
  },
};
