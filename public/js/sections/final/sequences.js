// Final problems 8 and 9: explicit and recursive formulas, geometric sums, induction with a shifted start.
import { int, pick, chance } from '../../core/rng.js';
import { Frac } from '../../core/frac.js';
import { mc, num, list, $ } from '../../core/q.js';
import induction from '../induction.js';

const B = BigInt;

function makeSeq() {
  if (chance(0.65)) {
    const a = pick([1, 2, 3, 4, 5, -2]), r = pick([2, 3, 4, 5, -2, -3]);
    return { kind: 'geo', a, r, at: (n) => B(a) * B(r) ** B(n), tex: `${a === 1 ? '' : a === -1 ? '-' : `${a}\\cdot `}${r < 0 ? `(${r})` : r}^n`, rec: `a_k = ${r}a_{k-1}` };
  }
  const a = int(-5, 9), d = pick([2, 3, 4, 5, 7, -3, -4]);
  return { kind: 'ari', a, d, at: (n) => B(a + d * n), tex: `${a === 0 ? '' : a} ${d < 0 ? '-' : a === 0 ? '' : '+'} ${Math.abs(d)}n`.trim(), rec: `a_k = a_{k-1} ${d < 0 ? '-' : '+'} ${Math.abs(d)}` };
}
const first = (s, k = 6) => Array.from({ length: k }, (_, n) => s.at(n));

function explicit() {
  const s = makeSeq();
  const t = first(s);
  const wrong = s.kind === 'geo'
    ? [`${s.a === 1 ? '' : `${s.a}\\cdot `}${s.r < 0 ? `(${s.r})` : s.r}^{n+1}`, `${s.r}\\cdot ${s.a < 0 ? `(${s.a})` : s.a}^n`, `${s.a} + ${s.r}n`, `${s.a === 1 ? '' : `${s.a}\\cdot `}${s.r < 0 ? `(${s.r})` : s.r}^{n-1}`]
    : [`${s.d} + ${s.a}n`, `${s.a} + ${s.d}(n+1)`, `${s.a}\\cdot ${s.d}^n`, `${s.a + s.d} + ${s.d}n`];
  return mc({
    prompt: `A sequence $a_0, a_1, a_2, \\dots$ begins $$${t.join(',\\ ')},\\ \\dots$$ Which explicit formula fits?`,
    answer: $(`a_n = ${s.tex}`), wrong: wrong.map((w) => $(`a_n = ${w}`)),
    explain: s.kind === 'geo'
      ? `Each term is ${s.r} times the one before (geometric), starting at $a_0 = ${s.a}$: $a_n = ${s.tex}$. Check $n = 0$ gives ${s.a}.`
      : `Each term adds ${s.d} (arithmetic), starting at $a_0 = ${s.a}$: $a_n = ${s.tex}$.`,
  });
}

function recursive() {
  const s = makeSeq();
  const t = first(s, 5);
  const ans = `a_0 = ${s.a},\\ ${s.rec}`;
  const wrong = s.kind === 'geo'
    ? [`a_0 = ${s.r},\\ a_k = ${s.a}a_{k-1}`, `a_0 = ${s.a},\\ a_k = a_{k-1} ${s.r < 0 ? '-' : '+'} ${Math.abs(s.r)}`, `a_1 = ${s.a},\\ ${s.rec}`, `a_0 = ${s.a},\\ a_k = ${s.r}^{k}a_{k-1}`]
    : [`a_0 = ${s.a},\\ a_k = ${s.d}a_{k-1}`, `a_0 = ${s.d},\\ a_k = a_{k-1} + ${s.a}`, `a_1 = ${s.a},\\ ${s.rec}`, `a_0 = ${s.a},\\ a_k = a_{k-1} + ${s.d}k`];
  return mc({
    prompt: `Give a recursive definition (for $k \\ge 1$) of the sequence $$${t.join(',\\ ')},\\ \\dots$$ that starts at $a_0$.`,
    answer: $(ans), wrong: wrong.map($),
    explain: `A recursive definition needs an initial value and a rule linking each term to the previous one: $${ans}$.`,
  });
}

function nextTerms() {
  const s = makeSeq();
  const t = first(s, 7);
  return list({
    prompt: `The sequence begins $${t.slice(0, 4).join(',\\ ')},\\ \\dots$ Find the next three terms.`,
    answer: t.slice(4, 7).map(String),
    explain: `$a_n = ${s.tex}$, so $a_4, a_5, a_6 = ${t.slice(4, 7).join(', ')}$.`,
  });
}

function geoSum() {
  const a = pick([1, 2, 3, 4]), r = pick([2, 3, 4]), m = int(4, 10);
  const val = B(a) * (B(r) ** B(m + 1) - 1n) / B(r - 1);
  const f = (k, e, den) => [`${k === 1 ? '' : k}${den === 1 ? `(${r}^{${e}} - 1)` : `\\cdot\\frac{${r}^{${e}} - 1}{${den}}`}`, new Frac(B(k) * (B(r) ** B(e) - 1n), den)];
  const sheet = a === 2 && r === 3;
  return num({
    prompt: `$a_n = ${a === 1 ? '' : `${a}\\cdot `}${r}^n$. Find $$\\sum_{n=0}^{${m}} a_n.$$`,
    answer: val,
    answerText: `$${f(a, m + 1, r - 1)[0]}$`,
    wrong: [f(a, m, r - 1), f(a, m + 2, r - 1), f(a, m + 1, r), f(1, m + 1, r - 1)],
    explain: `Factor out ${a} and use $\\sum_{n=0}^{m} r^n = \\frac{r^{m+1} - 1}{r - 1}$: $$${a}\\cdot\\frac{${r}^{${m + 1}} - 1}{${r - 1}} = ${val}$$${sheet ? ` (Sheet 8(c): $\\sum_{n=0}^{8} 2\\cdot 3^n = 2\\cdot\\frac{3^9 - 1}{2} = 3^9 - 1$.)` : ''}`,
  });
}

function nthTerm() {
  const s = makeSeq();
  let n = int(6, 12);
  while (n > 4 && s.at(n) ** 2n >= 10n ** 12n) n--;
  return num({
    prompt: `$a_0, a_1, \\dots$ begins $${first(s, 4).join(',\\ ')},\\ \\dots$ Find $a_{${n}}$.`,
    answer: s.at(n),
    explain: `$a_n = ${s.tex}$, so $a_{${n}} = ${s.at(n)}$. Careful: the first term is $a_0$, so $a_{${n}}$ is the ${n + 1}th term.`,
  });
}

/* ---------- Problem 9: Σ from i = 3 of 4^i, and sums that start somewhere else ---------- */
function shiftedGeoFormula() {
  const r = pick([2, 3, 4, 5]), s0 = pick([2, 3, 4]);
  const D = r - 1;
  const rs = r ** s0;
  // sum_{i=s0}^{n} r^i = r(r^n - r^{s0-1})/(r-1) = (r^{n+1} - r^{s0})/(r-1)
  const ans = `\\frac{${r}^{n+1} - ${rs}}{${D}}`;
  const wrong = [`\\frac{${r}^{n+1} - 1}{${D}}`, `\\frac{${r}^{n} - ${rs}}{${D}}`, `\\frac{${r}^{n+1} - ${r ** (s0 - 1)}}{${D}}`, `\\frac{${r}^{n+1} - ${rs}}{${r}}`];
  return mc({
    prompt: `For $n \\ge ${s0}$, which formula equals $$\\sum_{i=${s0}}^{n} ${r}^i = ${r}^{${s0}} + ${r}^{${s0 + 1}} + \\cdots + ${r}^n?$$`,
    answer: $(ans), wrong: wrong.map((w) => $(w)),
    explain: `Full geometric sum minus the missing start: $$\\frac{${r}^{n+1} - 1}{${D}} - \\frac{${r}^{${s0}} - 1}{${D}} = \\frac{${r}^{n+1} - ${rs}}{${D}}.$$ Check $n = ${s0}$: you should get just $${r}^{${s0}} = ${rs}$.${r === 4 && s0 === 3 ? ' This is sheet 9: $\\frac{4^{n+1} - 64}{3} = \\frac{4(4^n - 16)}{3}$.' : ''}`,
  });
}

function sheet9Step() {
  return mc({
    prompt: 'Proving $P(n)$: $\\sum_{i=3}^{n} 4^i = \\frac{4(4^n - 16)}{3}$ for $n \\ge 3$. Assuming $P(k)$, the left side of $P(k+1)$ is $\\frac{4(4^k - 16)}{3} + 4^{k+1}$. This simplifies to:',
    answer: '$\\frac{4(4^{k+1} - 16)}{3}$',
    wrong: ['$\\frac{4(4^{k} - 16)}{3} + 4$', '$\\frac{4(4^{k+1} - 64)}{3}$', '$\\frac{4^{k+2} - 16}{3}$'],
    explain: '$$\\frac{4\\cdot 4^k - 64 + 3\\cdot 4^{k+1}}{3} = \\frac{4^{k+1} + 3\\cdot 4^{k+1} - 64}{3} = \\frac{4\\cdot 4^{k+1} - 64}{3} = \\frac{4(4^{k+1} - 16)}{3}.$$ Base case $n = 3$: left $4^3 = 64$, right $\\frac{4(64 - 16)}{3} = 64$. ✓',
  });
}

function useFormula() {
  const top = int(5, 9), from = pick([1, 2]);
  // sum_{i=from}^{top} 4^i = (sum from 3) + 4^from + ... + 4^2
  const extra = from === 2 ? '4^2' : '4 + 4^2';
  const exact = (4n ** B(top + 1) - 4n ** B(from)) / 3n;
  return num({
    prompt: `Use $\\sum_{i=3}^{n} 4^i = \\frac{4(4^n - 16)}{3}$ to evaluate $$\\sum_{i=${from}}^{${top}} 4^i.$$`,
    answer: exact,
    answerText: `$${extra} + \\frac{4(4^{${top}} - 16)}{3}$`,
    wrong: [
      [`${extra} + \\frac{4(4^{${top}} + 16)}{3}`, 4n ** 2n + (from === 1 ? 4n : 0n) + (4n * (4n ** B(top) + 16n)) / 3n + 1n],
      [`\\frac{4(4^{${top}} - 16)}{3}`, (4n * (4n ** B(top) - 16n)) / 3n],
      [`${extra} + \\frac{4(4^{${top + 1}} - 16)}{3}`, 4n ** 2n + (4n * (4n ** B(top + 1) - 16n)) / 3n + 7n],
      [`\\frac{4(4^{${top}} - 1)}{3}`, (4n * (4n ** B(top) - 1n)) / 3n + 5n],
    ],
    explain: `The formula starts at $i = 3$, so add the missing first term${from === 1 ? 's' : ''} by hand: $${extra} + \\frac{4(4^{${top}} - 16)}{3}$. (Sheet 9(b) prints $4^7 + 16$ in the answer; it should be $4^7 - 16$.)`,
  });
}

const indKinds = Object.fromEntries(Object.entries(induction.kinds).filter(([k]) => ['baseCase', 'hypothesis', 'goal', 'algebra', 'orderProof'].includes(k)));

export const sequences = {
  id: 'sequences',
  title: 'Sequences',
  group: 'Sequences & induction',
  sheet: [8],
  blurb: 'Explicit formula, recursive definition, and the geometric sum of a sequence.',
  kinds: {
    explicit: { label: 'Explicit formula', gen: explicit },
    recursive: { label: 'Recursive definition', gen: recursive },
    nextTerms: { label: 'Next terms', gen: nextTerms },
    nthTerm: { label: 'Jump to a term', gen: nthTerm },
    geoSum: { label: 'Sum the sequence', gen: geoSum },
  },
};

export const finalInduction = {
  id: 'induction',
  title: 'Induction',
  group: 'Sequences & induction',
  sheet: [9],
  blurb: 'Prove Σ 4^i from i = 3, then use the formula for a sum that starts elsewhere.',
  kinds: {
    shiftedGeoFormula: { label: 'Sums from i = 3', gen: shiftedGeoFormula },
    sheet9Step: { label: 'Sheet 9 inductive step', gen: sheet9Step },
    useFormula: { label: 'Use the formula', gen: useFormula },
    ...indKinds,
  },
};
