// Sheet problem 11: functions on infinite sets and on strings, like l(s) = length of s.
import { int, pick, chance, shuffle } from '../core/rng.js';
import { mc, num, text, $ } from '../core/q.js';

const bits = (n) => Array.from({ length: n }, () => (chance(0.5) ? '1' : '0')).join('');
const S01 = '\\{0,1\\}^*';
const Z0 = '\\mathbb{Z}_{\\ge 0}';

// [name/definition, one-to-one?, onto?, reason 1-1, reason onto]
const BANK = [
  [`l: ${S01} \\to ${Z0},\\ l(s) = \\text{length of } s`, false, true, '$l(0) = l(1) = 1$ but $0 \\ne 1$', 'every $n \\ge 0$ is the length of the string of $n$ zeros'],
  ['f: \\mathbb{Z} \\to \\mathbb{Z},\\ f(n) = 2n', true, false, '$2a = 2b \\Rightarrow a = b$', '$1$ is not $2n$ for any integer $n$'],
  ['f: \\mathbb{Z} \\to \\mathbb{Z},\\ f(n) = n + 3', true, true, '$a + 3 = b + 3 \\Rightarrow a = b$', 'given $m$, take $n = m - 3$'],
  ['f: \\mathbb{Z} \\to \\mathbb{Z},\\ f(n) = n^2', false, false, '$f(1) = f(-1) = 1$', '$2$ is not a perfect square'],
  [`f: ${Z0} \\to ${Z0},\\ f(n) = n^2`, true, false, 'squares of non-negative numbers are distinct', '$2$ is not a perfect square'],
  ['f: \\mathbb{R} \\to \\mathbb{R},\\ f(x) = x^3', true, true, 'cube roots are unique', 'given $y$, take $x = \\sqrt[3]{y}$'],
  ['f: \\mathbb{R} \\to \\mathbb{R},\\ f(x) = x^2', false, false, '$f(2) = f(-2)$', '$-1$ is never a square'],
  ['f: \\mathbb{R} \\to \\mathbb{R}_{\\ge 0},\\ f(x) = x^2', false, true, '$f(2) = f(-2)$', 'given $y \\ge 0$, take $x = \\sqrt{y}$'],
  ['f: \\mathbb{Z} \\to \\mathbb{Z},\\ f(n) = \\lfloor n/2 \\rfloor', false, true, '$f(0) = f(1) = 0$', 'given $m$, take $n = 2m$'],
  ['f: \\mathbb{R} \\to \\mathbb{R},\\ f(x) = 3x - 5', true, true, '$3a - 5 = 3b - 5 \\Rightarrow a = b$', 'given $y$, take $x = (y + 5)/3$'],
  ['f: \\mathbb{Z} \\to \\mathbb{Z},\\ f(n) = 3n - 5', true, false, '$3a - 5 = 3b - 5 \\Rightarrow a = b$', '$0 = 3n - 5$ needs $n = 5/3$'],
  [`r: ${S01} \\to ${S01},\\ r(s) = s \\text{ reversed}`, true, true, 'reversing twice gives back $s$, so distinct strings have distinct reversals', 'any $t$ is the reversal of $t$ reversed'],
  [`g: ${S01} \\to ${S01},\\ g(s) = s0`, true, false, 'if $s0 = t0$ then $s = t$', 'the string $1$ does not end in $0$'],
  [`c: ${S01} \\to ${Z0},\\ c(s) = \\text{number of 1s in } s`, false, true, '$c(10) = c(01) = 1$', 'the string of $n$ ones has $n$ ones'],
  [`f: \\mathbb{Z} \\to ${Z0},\\ f(n) = |n|`, false, true, '$f(3) = f(-3)$', 'every $m \\ge 0$ is $|m|$'],
  ['f: \\mathbb{Z} \\times \\mathbb{Z} \\to \\mathbb{Z},\\ f(a, b) = a + b', false, true, '$f(1, 0) = f(0, 1)$', 'given $m$, take $(m, 0)$'],
  ['f: \\mathbb{Z} \\to \\mathbb{Z} \\times \\mathbb{Z},\\ f(n) = (n, n)', true, false, 'the first coordinate recovers $n$', '$(0, 1)$ is not of the form $(n, n)$'],
  ['f: \\mathcal{P}(\\{1,2,3\\}) \\to \\{0,1,2,3\\},\\ f(S) = |S|', false, true, '$f(\\{1\\}) = f(\\{2\\})$', 'sets of each size 0 to 3 exist'],
  ['f: \\mathbb{R} \\to \\mathbb{R},\\ f(x) = e^x', true, false, '$e^x$ is strictly increasing', '$e^x > 0$, so $-1$ is missed'],
  ['f: \\mathbb{Z}^+ \\to \\mathbb{Z}^+,\\ f(n) = n + 1', true, false, '$a + 1 = b + 1 \\Rightarrow a = b$', '$1$ is not $n + 1$ for a positive $n$'],
  ['f: \\mathbb{Z} \\to \\mathbb{Z},\\ f(n) = 4n - 5', true, false, '$4a - 5 = 4b - 5 \\Rightarrow a = b$', '$0 = 4n - 5$ needs $n = 5/4 \\notin \\mathbb{Z}$'],
  ['g: \\mathbb{R} \\to \\mathbb{R},\\ g(x) = 4x - 5', true, true, '$4a - 5 = 4b - 5 \\Rightarrow a = b$', 'given $y$, take $x = (y + 5)/4$'],
  ['h: \\mathbb{R}^+ \\to \\mathbb{R}^+,\\ h(x) = \\sqrt{x}', true, true, '$\\sqrt{a} = \\sqrt{b} \\Rightarrow a = b$ (square both sides)', 'given $y > 0$, take $x = y^2 > 0$'],
  ['f: \\mathbb{Z} \\to \\mathbb{Z},\\ f(n) = -n', true, true, '$-a = -b \\Rightarrow a = b$', 'given $m$, take $n = -m$'],
  [`v: ${S01} \\to ${Z0},\\ v(s) = \\text{value of } s \\text{ in binary}`, false, true, '$v(1) = v(01) = 1$', 'every $n$ has a binary representation'],
];

const OPTS = ['One-to-one and onto', 'One-to-one, not onto', 'Onto, not one-to-one', 'Neither'];
const label = (i, o) => (i && o ? OPTS[0] : i ? OPTS[1] : o ? OPTS[2] : OPTS[3]);

function classify() {
  const [d, i, o, ri, ro] = pick(BANK);
  return mc({
    prompt: `Classify $${d}$.`,
    answer: label(i, o), wrong: OPTS, keepOrder: false,
    explain: `${i ? 'One-to-one' : 'Not one-to-one'}: ${ri}. ${o ? 'Onto' : 'Not onto'}: ${ro}.`,
  });
}

function lengthOf() {
  const s = bits(int(3, 14));
  const which = pick(['l', 'l', 'ones', 'value']);
  if (which === 'ones') return num({ prompt: `$c(s)$ = the number of 1s in $s$. Find $c(${s})$.`, answer: [...s].filter((x) => x === '1').length, explain: `Count the 1s in $${s}$.` });
  if (which === 'value') {
    const t = bits(int(3, 8));
    return num({ prompt: `$v(s)$ = the value of $s$ read in binary. Find $v(${t})$.`, answer: parseInt(t, 2), explain: `$${t}_2 = ${[...t].map((b, i) => (b === '1' ? `2^{${t.length - 1 - i}}` : null)).filter(Boolean).join(' + ') || '0'} = ${parseInt(t, 2)}$.` });
  }
  return num({
    prompt: `$l: \\{0,1\\}^* \\to \\mathbb{Z}_{\\ge 0}$, $l(s)$ = the length of $s$. Find $l(${s})$.`,
    answer: s.length,
    explain: `$${s}$ has ${s.length} characters. (The sheet: $l(101011) = 6$, $l(00100100) = 8$.)`,
  });
}

function notOneToOne() {
  const n = int(2, 6);
  const a = bits(n); let b; do { b = bits(n); } while (b === a);
  const wrong = [];
  while (wrong.length < 3) { const c = bits(int(1, 7)), d = bits(int(1, 7)); if (c.length !== d.length) wrong.push(`$l(${c})$ and $l(${d})$`); }
  return mc({
    prompt: 'Which pair shows that $l$ (length) is **not** one-to-one?',
    answer: `$l(${a})$ and $l(${b})$`, wrong,
    explain: `$${a} \\ne ${b}$ but both have length ${n}: two different inputs, same output. One such pair is a complete counterexample.`,
  });
}

function ontoWitness() {
  const n = int(0, 9);
  const good = n === 0 ? '\\varepsilon' : '0'.repeat(n);
  return mc({
    prompt: `To show $l$ is onto, for each $n \\in \\mathbb{Z}_{\\ge 0}$ you name a string of length $n$. For $n = ${n}$, which works?`,
    answer: $(n === 0 ? '\\varepsilon \\text{ (the empty string)}' : good),
    wrong: [$('0'.repeat(n + 1)), $(n > 1 ? '1'.repeat(n - 1) : '11'), $(`${n}`), $('1'.repeat(n + 2))],
    explain: `Any string with exactly ${n} characters works; ${n === 0 ? 'the only one is the empty string $\\varepsilon$' : `$${good}$ is the simplest`}. In general, $l(\\underbrace{00\\cdots0}_{n}) = n$, so every $n$ is hit.`,
  });
}

function definitions() {
  const c = pick([
    { q: '$f: X \\to Y$ is **one-to-one** means:', a: 'For all $a, b \\in X$, if $f(a) = f(b)$ then $a = b$.', w: ['For all $y \\in Y$ there is $x \\in X$ with $f(x) = y$.', 'For all $a, b \\in X$, if $a = b$ then $f(a) = f(b)$.', 'Every $x \\in X$ has exactly one image.'], e: 'Equal outputs force equal inputs. (The third choice is true of every function.)' },
    { q: '$f: X \\to Y$ is **onto** means:', a: 'For all $y \\in Y$ there is $x \\in X$ with $f(x) = y$.', w: ['For all $x \\in X$ there is $y \\in Y$ with $f(x) = y$.', 'For all $a, b \\in X$, if $f(a) = f(b)$ then $a = b$.', '$|X| \\ge |Y|$.'], e: 'Every element of the co-domain is hit at least once.' },
    { q: 'To prove $f: \\mathbb{Z} \\to \\mathbb{Z}$, $f(n) = 4n + 1$ is one-to-one, you start:', a: 'Suppose $f(a) = f(b)$, so $4a + 1 = 4b + 1$.', w: ['Let $y \\in \\mathbb{Z}$ and solve $y = 4n + 1$.', 'Suppose $a = b$.', 'Check $f(0) \\ne f(1)$.'], e: 'Assume equal outputs and derive $a = b$: here subtract 1 and divide by 4.' },
    { q: 'To prove $f: \\mathbb{R} \\to \\mathbb{R}$, $f(x) = 4x + 1$ is onto, you:', a: 'Take any $y \\in \\mathbb{R}$ and show $x = \\frac{y - 1}{4}$ satisfies $f(x) = y$.', w: ['Suppose $f(a) = f(b)$ and show $a = b$.', 'Check that $f(0)$ and $f(1)$ are real numbers.', 'Show that $f(x) \\ne f(y)$ when $x \\ne y$.'], e: 'Onto: start from an arbitrary output and produce an input.' },
    { q: 'Is $f: \\mathbb{Z} \\to \\mathbb{Z}$, $f(n) = 4n + 1$ onto?', a: 'No: $f(n) = 0$ would need $n = -\\frac14 \\notin \\mathbb{Z}$.', w: ['Yes: take $n = \\frac{y - 1}{4}$.', 'Yes: it is one-to-one, so it is onto.', 'No: it is not one-to-one.'], e: 'The same formula on $\\mathbb{R}$ is onto, but on $\\mathbb{Z}$ the needed input is not an integer. Domain and co-domain matter.' },
  ]);
  return mc({ prompt: c.q, answer: c.a, wrong: c.w, explain: c.e });
}

function countStrings() {
  const k = pick([2, 3, 4]), n = int(2, 8);
  const alpha = Array.from({ length: k }, (_, i) => i).join(',');
  const kind = pick(['exact', 'upto']);
  if (kind === 'exact') return num({ prompt: `How many strings of length exactly ${n} use only the characters $\\{${alpha}\\}$?`, answer: BigInt(k) ** BigInt(n), explain: `${n} positions, ${k} choices each: $${k}^{${n}}$.` });
  let tot = 0n; for (let i = 0; i <= n; i++) tot += BigInt(k) ** BigInt(i);
  return num({ prompt: `How many strings over $\\{${alpha}\\}$ have length **at most** ${n} (including the empty string)?`, answer: tot, explain: `$\\sum_{i=0}^{${n}} ${k}^i = \\frac{${k}^{${n + 1}} - 1}{${k - 1}} = ${tot}$ (geometric sum).` });
}

export default {
  id: 'infinite',
  title: 'Functions on infinite sets',
  chapter: 6,
  sheet: [11],
  blurb: 'The length function on strings, and one-to-one / onto proofs on ℤ, ℝ and strings.',
  kinds: {
    classify: { label: 'One-to-one? Onto?', gen: classify },
    lengthOf: { label: 'Evaluate on strings', gen: lengthOf },
    notOneToOne: { label: 'Counterexample to one-to-one', gen: notOneToOne },
    ontoWitness: { label: 'Witness for onto', gen: ontoWitness },
    definitions: { label: 'Definitions and proof starts', gen: definitions },
    countStrings: { label: 'Counting strings', gen: countStrings },
  },
};
