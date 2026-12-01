// Sheet problem 1: writing sums and products with Σ and Π, and reading them back.
import { int, pick, chance, shuffle } from '../core/rng.js';
import { Frac } from '../core/frac.js';
import { mc, num, $ } from '../core/q.js';

const R = String.raw;

// Term families: numerator/denominator as functions of n, and TeX for the general term.
const FAMILIES = [
  { tex: (v) => R`\frac{${v}}{${v}+1}`, num: (n) => n, den: (n) => n + 1, alt: [(v) => R`\frac{${v}}{${v}+2}`, (v) => R`\frac{${v}+1}{${v}}`] },
  { tex: (v) => R`\frac{${v}^2}{3^${v}}`, num: (n) => n * n, den: (n) => 3 ** n, alt: [(v) => R`\frac{${v}^2}{3${v}}`, (v) => R`\frac{2${v}}{3^${v}}`] },
  { tex: (v) => R`\frac{1}{${v}^2}`, num: () => 1, den: (n) => n * n, alt: [(v) => R`\frac{1}{2${v}}`, (v) => R`\frac{1}{2^${v}}`] },
  { tex: (v) => R`\frac{${v}}{2^${v}}`, num: (n) => n, den: (n) => 2 ** n, alt: [(v) => R`\frac{${v}}{2${v}}`, (v) => R`\frac{2^${v}}{${v}}`] },
  { tex: (v) => R`\frac{1}{2${v}+1}`, num: () => 1, den: (n) => 2 * n + 1, alt: [(v) => R`\frac{1}{2${v}-1}`, (v) => R`\frac{1}{${v}+2}`] },
  { tex: (v) => R`\frac{${v}+1}{${v}^2}`, num: (n) => n + 1, den: (n) => n * n, alt: [(v) => R`\frac{${v}}{(${v}+1)^2}`, (v) => R`\frac{${v}+1}{2${v}}`] },
  { tex: (v) => R`\frac{2${v}-1}{2${v}}`, num: (n) => 2 * n - 1, den: (n) => 2 * n, alt: [(v) => R`\frac{2${v}+1}{2${v}}`, (v) => R`\frac{${v}-1}{${v}}`] },
  { tex: (v) => R`\frac{${v}^2}{${v}+1}`, num: (n) => n * n, den: (n) => n + 1, alt: [(v) => R`\frac{${v}}{${v}+1}`, (v) => R`\frac{${v}^2}{${v}^2+1}`] },
];

// Sign patterns, written as factors in front of the term.
const SIGNS = [
  { tex: '', s: () => 1 },
  { tex: '(-1)^{V}', s: (n) => (n % 2 ? -1 : 1) },
  { tex: '(-1)^{V+1}', s: (n) => (n % 2 ? 1 : -1) },
];
const signTex = (sg, v) => sg.tex.replace('V', v);

function expandSum(fam, sg, a, b) {
  let out = '';
  for (let n = a; n <= b; n++) {
    const s = sg.s(n);
    const t = R`\frac{${fam.num(n)}}{${fam.den(n)}}`;
    if (n === a) out += s < 0 ? `-${t}` : t;
    else out += ` ${s < 0 ? '-' : '+'} ${t}`;
  }
  return out;
}

const sumTex = (lo, hi, body, v = 'n', op = R`\sum`) => R`${op}_{${v}=${lo}}^{${hi}} ${body}`;

function toSigma() {
  const fam = pick(FAMILIES);
  const sg = pick(SIGNS);
  const a = 1;
  const b = int(4, 6);
  const body = (f, s) => `${signTex(s, 'n')}${s.tex ? ' ' : ''}${f('n')}`;
  const answer = $(sumTex(a, b, body(fam.tex, sg)));
  const otherSigns = SIGNS.filter((x) => x !== sg);
  const wrong = [
    $(sumTex(a, b, body(fam.tex, otherSigns[0]))),
    $(sumTex(a, b, body(fam.tex, otherSigns[1]))),
    $(sumTex(a, b, body(fam.alt[0], sg))),
    $(sumTex(a, b + 1, body(fam.tex, sg))),
    $(sumTex(a, b, body(fam.alt[1], sg))),
  ];
  return mc({
    prompt: `Write this using summation notation.\n\n$$${expandSum(fam, sg, a, b)}$$`,
    answer,
    wrong: shuffle(wrong.slice(0, 2)).concat(shuffle(wrong.slice(2))),
    explain: `Match three things: the general term ($${fam.tex('n')}$ gives ${[1, 2, 3].map((n) => `$\\frac{${fam.num(n)}}{${fam.den(n)}}$`).join(', ')}, …), the signs (${sg.tex ? `the first term is ${sg.s(1) < 0 ? 'negative' : 'positive'}, so use $${signTex(sg, 'n')}$` : 'all positive, no sign factor'}), and the count (${b} terms, so $n$ runs from 1 to ${b}).\n\n**Sign tip:** $(-1)^n$ is $-1$ at $n=1$; $(-1)^{n+1}$ is $+1$ at $n=1$.`,
  });
}

// Products: geometric-style factors, like 3 × 6 × 12 × ...
function toProduct() {
  const c = int(2, 5), r = int(2, 4), len = int(4, 7);
  const factors = Array.from({ length: len }, (_, i) => c * r ** i);
  const shown = factors.join(R` \times `);
  const fromOne = chance(0.5);
  const answer = fromOne
    ? $(sumTex(1, len, R`(${c}\cdot ${r}^{n-1})`, 'n', R`\prod`))
    : $(sumTex(0, len - 1, R`(${c}\cdot ${r}^{n})`, 'n', R`\prod`));
  const wrong = [
    $(sumTex(1, len, R`(${c}\cdot ${r}^{n})`, 'n', R`\prod`)),
    $(sumTex(0, len, R`(${c}\cdot ${r}^{n})`, 'n', R`\prod`)),
    $(sumTex(1, len, R`(${c}\cdot ${r}^{n-1})`, 'n', R`\sum`)),
    $(sumTex(1, len, R`(${c}\cdot ${r}n)`, 'n', R`\prod`)),
  ];
  return mc({
    prompt: `Write this product using $\\prod$ notation.\n\n$$${shown}$$`,
    answer,
    wrong: fromOne ? wrong : [wrong[0], wrong[1], wrong[3], $(sumTex(0, len - 1, R`(${c}\cdot ${r}^{n})`, 'n', R`\sum`))],
    explain: `Each factor is ${r} times the one before, starting at ${c}: the factors are $${c}\\cdot ${r}^0, ${c}\\cdot ${r}^1, \\dots, ${c}\\cdot ${r}^{${len - 1}}$. That is ${len} factors, so either $\\prod_{n=0}^{${len - 1}} ${c}\\cdot ${r}^n$ or $\\prod_{n=1}^{${len}} ${c}\\cdot ${r}^{n-1}$.\n\nCheck the first factor: plug in the lower limit and make sure you get ${c}, not ${c * r}. (Problem 1(c) on the sheet has exactly this slip: $\\prod_{n=1}^{6} 3\\cdot 2^n$ starts at 6, not 3.)`,
  });
}

// Evaluate a small sum or product.
const EVAL_TERMS = [
  { tex: (v) => R`(2${v}-1)`, f: (n) => 2 * n - 1 },
  { tex: (v) => R`${v}^2`, f: (n) => n * n },
  { tex: (v) => R`(${v}^2+1)`, f: (n) => n * n + 1 },
  { tex: (v) => R`(3${v}-2)`, f: (n) => 3 * n - 2 },
  { tex: (v) => R`2^${v}`, f: (n) => 2 ** n },
  { tex: (v) => R`(-1)^${v}\,${v}`, f: (n) => (n % 2 ? -n : n) },
  { tex: (v) => R`${v}(${v}+1)`, f: (n) => n * (n + 1) },
  { tex: (v) => R`(${v}+1)^2 - ${v}^2`, f: (n) => 2 * n + 1 },
];

function evaluateSum() {
  const t = pick(EVAL_TERMS);
  const v = pick(['i', 'k', 'j']);
  const lo = int(0, 2), hi = lo + int(2, 4);
  const vals = [];
  for (let n = lo; n <= hi; n++) vals.push(t.f(n));
  const total = vals.reduce((s, x) => s + x, 0);
  return num({
    prompt: `Evaluate.\n\n$$${sumTex(lo, hi, t.tex(v), v)}$$`,
    answer: total,
    explain: `Write out each term, plugging in $${v} = ${lo}, \\dots, ${hi}$:\n\n$$${vals.map((x, i) => (i && x >= 0 ? `+ ${x}` : i ? `+ (${x})` : `${x}`)).join(' ')} = ${total}$$`,
  });
}

function evaluateProduct() {
  const kind = pick(['k', 'frac', 'shift']);
  const v = pick(['i', 'k']);
  let tex, vals, lo, hi, explainVals;
  if (kind === 'k') {
    lo = int(1, 3); hi = lo + int(2, 3);
    tex = v; vals = []; for (let n = lo; n <= hi; n++) vals.push(new Frac(n));
  } else if (kind === 'shift') {
    lo = int(0, 2); hi = lo + int(2, 3);
    tex = R`(${v}+1)`; vals = []; for (let n = lo; n <= hi; n++) vals.push(new Frac(n + 1));
  } else {
    lo = int(1, 2); hi = lo + int(3, 6);
    tex = R`\frac{${v}}{${v}+1}`; vals = []; for (let n = lo; n <= hi; n++) vals.push(new Frac(n, n + 1));
  }
  const prod = vals.reduce((p, x) => p.mul(x), new Frac(1));
  explainVals = vals.map((x) => x.tex()).join(R` \cdot `);
  return num({
    prompt: `Evaluate.\n\n$$${sumTex(lo, hi, tex, v, R`\prod`)}$$`,
    answer: prod,
    explain: `$$${explainVals} = ${prod.tex()}$$${kind === 'frac' ? '\n\nThis product telescopes: each numerator cancels the denominator before it, leaving the first numerator over the last denominator.' : ''}`,
  });
}

// Peel off the last term: the move every induction proof uses.
const SPLIT_TERMS = [
  { tex: (v) => R`${v}^2`, at: (x) => R`(${x})^2`, bad: (x) => [R`${x.replace('+1', '')}^2`, R`(${x.replace('+1', '+2')})^2`] },
  { tex: (v) => R`2${v}`, at: (x) => R`2(${x})`, bad: (x) => [R`2${x.replace('+1', '')}`, R`2(${x.replace('+1', '+2')})`] },
  { tex: (v) => R`2^${v}`, at: (x) => R`2^{${x}}`, bad: (x) => [R`2^{${x.replace('+1', '')}}`, R`2^{${x.replace('+1', '+2')}}`] },
  { tex: (v) => R`${v}(${v}+1)`, at: (x) => R`(${x})(${x.replace('+1', '+2')})`, bad: (x) => [R`${x.replace('+1', '')}(${x})`, R`(${x})^2`] },
  { tex: (v) => R`\frac{1}{${v}(${v}+1)}`, at: (x) => R`\frac{1}{(${x})(${x.replace('+1', '+2')})}`, bad: (x) => [R`\frac{1}{${x.replace('+1', '')}(${x})}`, R`\frac{1}{(${x})^2}`] },
  { tex: (v) => R`(3${v}-2)`, at: (x) => R`(3(${x})-2)`, bad: (x) => [R`(3${x.replace('+1', '')}-2)`, R`(3(${x})-1)`] },
  { tex: (v) => R`${v}\cdot 3^${v}`, at: (x) => R`(${x})\cdot 3^{${x}}`, bad: (x) => [R`${x.replace('+1', '')}\cdot 3^{${x.replace('+1', '')}}`, R`3^{${x}}`] },
];

function splitOff() {
  const t = pick(SPLIT_TERMS);
  const lo = pick([0, 1]);
  const k = pick(['k', 'n', 'm']);
  const x = `${k}+1`;
  const left = sumTex(lo, x, t.tex('i'), 'i');
  const rest = sumTex(lo, k, t.tex('i'), 'i');
  return mc({
    prompt: `Fill in the blank.\n\n$$${left} = ${rest} + \\underline{\\quad ? \\quad}$$`,
    answer: $(t.at(x)),
    wrong: [...t.bad(x).map($), $(t.tex(k)), $(`${t.at(x)} - ${t.tex(k)}`)],
    explain: `The sum up to $${x}$ is the sum up to $${k}$ plus one more term: the general term evaluated at $i = ${x}$. Replace every $i$ with $(${x})$: $$${t.at(x)}$$ This is the first line of almost every inductive step.`,
  });
}

function countTerms() {
  const op = pick([R`\sum`, R`\prod`]);
  const v = pick(['i', 'k', 'n']);
  const lo = int(-3, 5), hi = lo + int(3, 40);
  const asSymbolic = chance(0.3);
  if (asSymbolic) {
    const m = pick(['m', 'p']);
    const c = int(0, 3);
    return mc({
      prompt: `How many terms are in $${sumTex(c, m, R`a_{${v}}`, v, op)}$ (for $${m} \\ge ${c}$)?`,
      answer: $(c === 0 ? `${m}+1` : c === 1 ? m : `${m}-${c - 1}`),
      wrong: [$(m), $(`${m}+1`), $(`${m}-${c}`), $(`${m}-1`), $(`${m}-${c + 1}`)],
      explain: `From $${c}$ to $${m}$ there are $\\text{upper} - \\text{lower} + 1 = ${m} - ${c} + 1$ terms.`,
    });
  }
  return num({
    prompt: `How many terms are in $${sumTex(lo, hi, R`a_{${v}}`, v, op)}$?`,
    answer: hi - lo + 1,
    explain: `Count = upper − lower + 1 = $${hi} - (${lo}) + 1 = ${hi - lo + 1}$. Forgetting the $+1$ is the classic off-by-one.`,
  });
}

// Change of variable j = i - s.
function shiftIndex() {
  const s = pick([1, 2, -1]);
  const lo = int(1, 3);
  const top = pick(['n', 'n+1', 'm']);
  const c = int(1, 4);
  const shiftExpr = (base, d) => {
    if (d === 0) return base;
    if (base === 'n+1') return d + 1 === 0 ? 'n' : `n${d + 1 > 0 ? '+' : '-'}${Math.abs(d + 1)}`;
    return `${base}${d > 0 ? '+' : '-'}${Math.abs(d)}`;
  };
  const term = (v, d) => {
    const a = d === 0 ? v : `${v}${d > 0 ? '+' : '-'}${Math.abs(d)}`;
    const bc = d + c === 0 ? v : `${v}${d + c > 0 ? '+' : '-'}${Math.abs(d + c)}`;
    return R`\frac{${a}}{${bc}}`;
  };
  const orig = sumTex(lo, top, term('i', 0), 'i');
  // i = j + s
  const answer = $(sumTex(lo - s, shiftExpr(top, -s), term('j', s), 'j'));
  const wrong = [
    $(sumTex(lo, top, term('j', s), 'j')),
    $(sumTex(lo - s, shiftExpr(top, -s), term('j', -s), 'j')),
    $(sumTex(lo + s, shiftExpr(top, s), term('j', s), 'j')),
    $(sumTex(lo - s, shiftExpr(top, -s), term('j', 0), 'j')),
  ];
  return mc({
    prompt: `Rewrite with the new index $j = i ${s > 0 ? '-' : '+'} ${Math.abs(s)}$.\n\n$$${orig}$$`,
    answer, wrong,
    explain: `Since $j = i ${s > 0 ? '-' : '+'} ${Math.abs(s)}$, we have $i = j ${s > 0 ? '+' : '-'} ${Math.abs(s)}$. Change three things together:\n- lower limit: $i = ${lo}$ becomes $j = ${lo - s}$\n- upper limit: $i = ${top}$ becomes $j = ${shiftExpr(top, -s)}$\n- the term: replace every $i$ with $j ${s > 0 ? '+' : '-'} ${Math.abs(s)}$`,
  });
}

// Definition from class: sum_{i=m}^{n} a_i = a_m + a_{m+1} + ... + a_n
function definition() {
  const m = int(0, 3), n = m + int(2, 4);
  const v = pick(['i', 'k']);
  const terms = [];
  for (let i = m; i <= n; i++) terms.push(`a_{${i}}`);
  return mc({
    prompt: `By definition, $${sumTex(m, n, `a_${v}`, v)}$ means:`,
    answer: $(terms.join(' + ')),
    wrong: [
      $(terms.slice(1).join(' + ')),
      $([...terms, `a_{${n + 1}}`].join(' + ')),
      $(terms.slice(0, -1).join(' + ')),
      $(terms.join(R` \cdot `)),
    ],
    explain: `$\\sum_{i=m}^{n} a_i = a_m + a_{m+1} + \\cdots + a_n$: start at the lower limit, stop at the upper limit, include both ends. Here that is ${n - m + 1} terms.`,
  });
}

export default {
  id: 'notation',
  title: 'Σ and Π notation',
  chapter: 5,
  sheet: [1],
  blurb: 'Reading and writing sums and products, index shifts, peeling off the last term.',
  kinds: {
    toSigma: { label: 'Expanded sum → Σ', gen: toSigma },
    toProduct: { label: 'Expanded product → Π', gen: toProduct },
    definition: { label: 'What Σ means', gen: definition },
    evaluateSum: { label: 'Evaluate a sum', gen: evaluateSum },
    evaluateProduct: { label: 'Evaluate a product', gen: evaluateProduct },
    splitOff: { label: 'Peel off the last term', gen: splitOff },
    countTerms: { label: 'Count the terms', gen: countTerms },
    shiftIndex: { label: 'Change of variable', gen: shiftIndex },
  },
};
