// Sheet problem 4: a_k = c·a_{k-1} + d. Terms, iteration, closed form, proof.
import { int, pick, chance } from '../core/rng.js';
import { Frac } from '../core/frac.js';
import { mc, num, list, $, plus } from '../core/q.js';

const R = String.raw;

/** A recurrence a_k = c a_{k-1} + d with a_{n0} = s. */
function makeRec() {
  const c = pick([2, 2, 3, 3, 4, 5]);
  const d = pick([1, 1, 2, -1, 3]);
  const s = pick([1, 1, 2, 0, 3]);
  const n0 = pick([1, 1, 0]);
  return { c, d, s, n0 };
}

const recTex = ({ c, d, s, n0 }) => R`a_{${n0}} = ${s} \text{ and } a_k = ${c}a_{k-1} ${plus(d)} \text{ for all } k \ge ${n0 + 1}`;

function terms({ c, d, s }, count) {
  const out = [BigInt(s)];
  while (out.length < count) out.push(BigInt(c) * out[out.length - 1] + BigInt(d));
  return out;
}

/** Closed form: a_n = (s - p) c^(n - n0) + p, p = d / (1 - c). */
function closed({ c, d, s, n0 }) {
  const p = new Frac(d, 1 - c);
  const A = new Frac(s).sub(p);
  return { A, p, at: (n) => A.mul(new Frac(c).pow(n - n0)).add(p) };
}

/** TeX of A·c^{n-n0} + p in its nicest form. */
function closedTex({ c, n0 }, A, p) {
  const e = n0 === 0 ? 'n' : `n-${n0}`;
  const pw = R`${c}^{${e}}`;
  // Common denominator form when A and p share a denominator > 1, e.g. (3^n - 1)/2
  if (A.d === p.d && A.d > 1n) {
    const an = A.n, pn = p.n;
    const lead = an === 1n ? pw : an === -1n ? `-${pw}` : `${an}\\cdot ${pw}`;
    // Absorb A = c^j / D into exponent: (3/2) 3^{n-1} = 3^n / 2
    return R`\frac{${lead} ${pn < 0n ? '-' : '+'} ${pn < 0n ? -pn : pn}}{${A.d}}`;
  }
  const lead = A.eq(1) ? pw : A.eq(-1) ? `-${pw}` : R`${A.tex()}\cdot ${pw}`;
  if (p.n === 0n) return lead;
  return `${lead} ${p.sgn() < 0 ? '-' : '+'} ${p.sgn() < 0 ? p.neg().tex() : p.tex()}`;
}

function firstTerms() {
  const rec = makeRec();
  const count = 6;
  const t = terms(rec, count);
  return list({
    prompt: `A sequence is defined by $${recTex(rec)}$. Find the first ${count} terms, $a_{${rec.n0}}$ through $a_{${rec.n0 + count - 1}}$.`,
    answer: t.map(String),
    explain: `Apply the rule one step at a time:\n$$\\begin{aligned}${t.slice(1).map((x, i) => R`a_{${rec.n0 + i + 1}} &= ${rec.c}\cdot ${t[i] < 0n ? `(${t[i]})` : t[i]} ${plus(rec.d)} = ${x}`).join(R`\\`)}\\end{aligned}$$`,
  });
}

function iterationForm() {
  const rec = { ...makeRec(), s: 1, n0: 1, d: 1 };
  rec.c = pick([2, 3, 4, 5]);
  const c = rec.c;
  const ans = R`a_n = ${c}^{n-1} + ${c}^{n-2} + \cdots + ${c} + 1`;
  return mc({
    prompt: `Let $a_1 = 1$ and $a_k = ${c}a_{k-1} + 1$. Iterating: $$a_2 = ${c} + 1,\\quad a_3 = ${c}^2 + ${c} + 1,\\quad a_4 = ${c}^3 + ${c}^2 + ${c} + 1, \\dots$$ Which guess fits the pattern?`,
    answer: $(ans),
    wrong: [
      $(R`a_n = ${c}^{n} + ${c}^{n-1} + \cdots + ${c} + 1`),
      $(R`a_n = ${c}^{n-1} + ${c}^{n-2} + \cdots + ${c}`),
      $(R`a_n = ${c}^{n-2} + \cdots + ${c} + 1`),
      $(R`a_n = ${c}^{n-1} + 1`),
    ],
    explain: `$a_4$ has top power $${c}^3$, so $a_n$ has top power $${c}^{n-1}$, and every power down to $${c}^0 = 1$ appears. Check $n = 1$: just $1$. ✓ This is sheet 4(b).`,
  });
}

function simplifyIteration() {
  const c = pick([2, 3, 4, 5, 6]);
  const ans = c === 2 ? R`2^{n} - 1` : R`\frac{${c}^{n} - 1}{${c - 1}}`;
  const wrong = c === 2
    ? [R`2^{n-1} - 1`, R`2^{n+1} - 1`, R`2^{n} + 1`, R`\frac{2^{n} - 1}{2}`]
    : [R`\frac{${c}^{n-1} - 1}{${c - 1}}`, R`\frac{${c}^{n+1} - 1}{${c - 1}}`, R`\frac{${c}^{n} - 1}{${c}}`, R`\frac{${c}^{n} + 1}{${c - 1}}`];
  return mc({
    prompt: `Use $1 + r + \\cdots + r^{m} = \\frac{r^{m+1} - 1}{r - 1}$ to simplify $$${c}^{n-1} + ${c}^{n-2} + \\cdots + ${c} + 1$$`,
    answer: $(ans), wrong: wrong.map($),
    explain: `Here $r = ${c}$ and the top exponent is $m = n - 1$, so $m + 1 = n$: $$\\frac{${c}^{n} - 1}{${c} - 1}${c === 2 ? ' = 2^n - 1' : ''}$$ (Sheet 4(c): with $c = 3$ this is $\\frac{3^n - 1}{2}$.)`,
  });
}

function closedForm() {
  let rec, cf;
  do { rec = makeRec(); cf = closed(rec); } while (cf.A.n === 0n);
  const good = closedTex(rec, cf.A, cf.p);
  const alt = [
    closedTex(rec, cf.A, cf.p.neg()),
    closedTex({ ...rec, n0: rec.n0 + 1 }, cf.A, cf.p),
    closedTex({ ...rec, n0: rec.n0 === 0 ? 1 : 0 }, cf.A, cf.p),
    closedTex(rec, cf.A.add(1), cf.p),
    closedTex(rec, new Frac(rec.s), new Frac(0)),
  ].filter((x) => x !== good);
  const vals = [rec.n0, rec.n0 + 1, rec.n0 + 2].map((n) => `a_{${n}} = ${cf.at(n).tex()}`).join(',\\ ');
  return mc({
    prompt: `Which formula gives the terms of $$${recTex(rec)}?$$`,
    answer: $(`a_n = ${good}`),
    wrong: alt.map((x) => $(`a_n = ${x}`)),
    explain: `Plug in small $n$ and compare with the sequence: the right formula gives $${vals}$, matching $${terms(rec, 3).join(', ')}$. The wrong ones fail at the very first term or the second.\n\nGeneral recipe: iterate to $a_n = c^{n-${rec.n0}}a_{${rec.n0}} + d(c^{n-${rec.n0}-1} + \\cdots + 1)$, then use the geometric sum.`,
  });
}

function valueAt() {
  const rec = makeRec();
  // Keep the answer short enough to type (under a million).
  let n = rec.n0 + int(6, 10);
  while (n > rec.n0 + 4 && closed(rec).at(n).n ** 2n >= 10n ** 12n) n--;
  const v = closed(rec).at(n);
  return num({
    prompt: `For $${recTex(rec)}$, find $a_{${n}}$. (Find a formula first; adding it up step by step is slow.)`,
    answer: v,
    explain: `Closed form: $a_n = ${closedTex(rec, closed(rec).A, closed(rec).p)}$. At $n = ${n}$ that gives $${v.tex()}$.`,
  });
}

function proofStep() {
  const c = pick([2, 3, 4]);
  const D = c - 1;
  // a_n = (c^n - 1)/(c - 1) with a_1 = 1, a_k = c a_{k-1} + 1
  const cf = c === 2 ? R`2^{k} - 1` : R`\frac{${c}^{k} - 1}{${D}}`;
  const ans = c === 2 ? R`2^{k+1} - 1` : R`\frac{${c}^{k+1} - 1}{${D}}`;
  const mid = c === 2 ? R`2(2^{k} - 1) + 1 = 2^{k+1} - 2 + 1` : R`${c}\cdot\frac{${c}^{k} - 1}{${D}} + 1 = \frac{${c}^{k+1} - ${c} + ${D}}{${D}}`;
  return mc({
    prompt: `Proving $a_n = ${c === 2 ? '2^n - 1' : `\\frac{${c}^n - 1}{${D}}`}$ for $a_1 = 1$, $a_k = ${c}a_{k-1} + 1$. Assume $a_k = ${cf}$. Then $a_{k+1} = ${c}a_k + 1$ equals:`,
    answer: $(ans),
    wrong: c === 2
      ? [R`2^{k+1} - 2`, R`2^{k} + 1`, R`2^{k+1} + 1`].map($)
      : [R`\frac{${c}^{k+1} - ${c}}{${D}}`, R`\frac{${c}^{k+1} - 1}{${D}} + 1`, R`\frac{${c}^{k} - 1}{${D}} + 1`].map($),
    explain: `$$a_{k+1} = ${mid} = ${ans}$$ which is the formula with $n = k + 1$. This is sheet 4(d).`,
  });
}

function recognize() {
  const kind = pick(['arith', 'geom', 'tri']);
  const s = int(1, 6), d = int(2, 7);
  if (kind === 'arith') {
    return mc({
      prompt: `$a_0 = ${s}$ and $a_k = a_{k-1} + ${d}$ for $k \\ge 1$. Then $a_n =$`,
      answer: $(`${s} + ${d}n`),
      wrong: [$(`${s}\\cdot ${d}^n`), $(`${s} + ${d}(n-1)`), $(`${d} + ${s}n`), $(`${s}n + ${d}`)],
      explain: `Each step adds ${d}; after $n$ steps you have added it $n$ times: $a_n = ${s} + ${d}n$ (arithmetic sequence).`,
    });
  }
  if (kind === 'geom') {
    return mc({
      prompt: `$a_0 = ${s}$ and $a_k = ${d}a_{k-1}$ for $k \\ge 1$. Then $a_n =$`,
      answer: $(`${s === 1 ? '' : `${s}\\cdot `}${d}^n`),
      wrong: [$(`${s} + ${d}n`), $(`${s === 1 ? '' : `${s}\\cdot `}${d}^{n-1}`), $(`${d}\\cdot ${s}^n`), $(`${s * d}^n`)],
      explain: `Each step multiplies by ${d}; after $n$ steps: $a_n = ${s}\\cdot ${d}^n$ (geometric sequence).`,
    });
  }
  return mc({
    prompt: `$a_1 = 1$ and $a_k = a_{k-1} + k$ for $k \\ge 2$. Then $a_n =$`,
    answer: $(R`\frac{n(n+1)}{2}`),
    wrong: [$(R`\frac{n(n-1)}{2}`), $(R`n^2`), $(R`2^n - 1`), $(R`\frac{(n+1)(n+2)}{2}`)],
    explain: `Iterating gives $a_n = 1 + 2 + \\cdots + n = \\frac{n(n+1)}{2}$.`,
  });
}

export default {
  id: 'recursion',
  title: 'Recursion & iteration',
  chapter: 5,
  sheet: [4],
  blurb: 'Compute terms, guess a formula by iteration, simplify it, prove it.',
  kinds: {
    firstTerms: { label: 'First terms', gen: firstTerms },
    iterationForm: { label: 'Guess by iteration', gen: iterationForm },
    simplifyIteration: { label: 'Simplify with the geometric sum', gen: simplifyIteration },
    closedForm: { label: 'Match the closed form', gen: closedForm },
    valueAt: { label: 'Jump to a far term', gen: valueAt },
    proofStep: { label: 'Inductive step', gen: proofStep },
    recognize: { label: 'Arithmetic / geometric', gen: recognize },
  },
};
