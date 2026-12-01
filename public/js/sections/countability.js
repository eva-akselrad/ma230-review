// Sheet problems 12 and 15: countable vs uncountable, Cantor's diagonal argument.
import { int, pick, chance } from '../core/rng.js';
import { mc, tf, text, order, $ } from '../core/q.js';

const SETS = [
  ['\\mathbb{Z}', true, 'list it as $0, 1, -1, 2, -2, \\dots$'],
  ['\\mathbb{Q}', true, 'list fractions $p/q$ by $|p| + q$ (Cantor\'s zig-zag)'],
  ['\\mathbb{Z}^+ \\times \\mathbb{Z}^+', true, 'list pairs by their sum $a + b$'],
  ['\\mathbb{R}', false, 'it contains $(0, 1)$, which is uncountable by the diagonal argument'],
  ['(0, 1)', false, 'Cantor\'s diagonal argument'],
  ['[0, 0.001]', false, 'any interval of reals with more than one point is uncountable'],
  ['\\{0,1\\}^* \\text{ (all finite bit strings)}', true, 'list by length, then alphabetically'],
  ['2^{\\mathbb{N}} \\text{ (all functions } \\mathbb{N} \\to \\{0,1\\})', false, 'diagonal argument (sheet problem 15)'],
  ['\\mathcal{P}(\\mathbb{N})', false, 'subsets of $\\mathbb{N}$ correspond to functions $\\mathbb{N} \\to \\{0,1\\}$'],
  ['\\mathbb{R} - \\mathbb{Q} \\text{ (irrationals)}', false, 'if it were countable, $\\mathbb{R} = \\mathbb{Q} \\cup (\\mathbb{R} - \\mathbb{Q})$ would be countable'],
  ['\\text{the even integers}', true, '$n \\mapsto 2n$ style listing: $0, 2, -2, 4, -4, \\dots$'],
  ['\\text{the prime numbers}', true, 'an infinite subset of $\\mathbb{N}$'],
  ['\\mathbb{R} \\times \\mathbb{R}', false, 'it contains a copy of $\\mathbb{R}$'],
  ['\\text{all finite subsets of } \\mathbb{N}', true, 'each is coded by a finite bit string'],
  ['\\text{polynomials with integer coefficients}', true, 'list by degree + size of coefficients; finitely many in each group'],
  ['\\text{all infinite sequences of 0s and 1s}', false, 'this is $2^{\\mathbb{N}}$: diagonal argument'],
  ['\\{1, 2, \\dots, 10^{100}\\}', true, 'finite sets are countable'],
  ['\\mathbb{Z} \\times \\mathbb{Z} \\times \\mathbb{Z}', true, 'a finite product of countable sets is countable'],
];

function classify() {
  const [s, c, why] = pick(SETS);
  return tf({ prompt: `Is $${s}$ countable?`, truth: c, labels: ['Countable', 'Uncountable'], explain: `${c ? 'Countable' : 'Uncountable'}: ${why}.` });
}

const FACTS = [
  ['Every subset of a countable set is countable.', true, 'Take the listing of the big set and skip the elements not in the subset.'],
  ['Every subset of an uncountable set is uncountable.', false, '$\\mathbb{N} \\subseteq \\mathbb{R}$ is countable.'],
  ['The union of two countable sets is countable.', true, 'Alternate between the two lists.'],
  ['If $A$ is uncountable and $B$ is countable, then $A - B$ is uncountable.', true, 'Otherwise $A = (A - B) \\cup (A \\cap B)$ would be a union of two countable sets (sheet 12).'],
  ['The intersection of two uncountable sets is uncountable.', false, '$(0, 1) \\cap (2, 3) = \\varnothing$.'],
  ['The union of two uncountable sets is uncountable.', true, 'It contains an uncountable set.'],
  ['$\\mathbb{Q}$ is uncountable because between any two rationals there is another.', false, 'Density has nothing to do with it; $\\mathbb{Q}$ is countable.'],
  ['If there is a one-to-one function $A \\to \\mathbb{N}$, then $A$ is countable.', true, 'It matches $A$ with a subset of $\\mathbb{N}$.'],
  ['If there is an onto function $\\mathbb{N} \\to A$, then $A$ is countable.', true, '$f(0), f(1), f(2), \\dots$ lists every element of $A$ (with repeats, which you can skip).'],
  ['$\\mathbb{Z}$ is "bigger" than $\\mathbb{N}$, so it is uncountable.', false, 'Both are countably infinite; $0, 1, -1, 2, -2, \\dots$ is a one-to-one correspondence with $\\mathbb{N}$.'],
  ['A set is countable if it is finite or has a one-to-one correspondence with $\\mathbb{Z}^+$.', true, 'That is the definition.'],
];

function fact() {
  const [q, t, e] = pick(FACTS);
  return tf({ prompt: `True or false: ${q}`, truth: t, explain: e });
}

function diagonal() {
  const n = int(4, 6);
  const rows = Array.from({ length: n }, () => Array.from({ length: n + 2 }, () => (chance(0.5) ? 1 : 0)));
  const g = rows.map((r, i) => 1 - r[i]).join('');
  const table = `\\begin{array}{c|${'c'.repeat(n + 2)}c} & ${Array.from({ length: n + 2 }, (_, j) => j + 1).join(' & ')} & \\\\ \\hline ${rows.map((r, i) => `f_{${i + 1}} & ${r.map((b, j) => (j === i ? `\\boxed{${b}}` : b)).join(' & ')} & \\cdots`).join(' \\\\ ')}\\end{array}`;
  return text({
    prompt: `Functions $f_1, f_2, \\dots, f_${n}$ from $\\mathbb{N}$ to $\\{0, 1\\}$ begin like this: $$${table}$$ Define $g(i) = 1 - f_i(i)$. Type $g(1)g(2)\\cdots g(${n})$ as a bit string.`,
    answer: g, placeholder: 'Bits, like 0110',
    explain: `Flip the boxed diagonal: $${rows.map((r, i) => r[i]).join('')} \\to ${g}$. Now $g$ differs from $f_i$ in position $i$, so $g$ is none of them. That's why no list of functions $\\mathbb{N} \\to \\{0,1\\}$ can be complete.`,
  });
}

function whyDiagonal() {
  return mc({
    prompt: 'In the diagonal argument, $g(n) = 1 - f_n(n)$. Why is $g$ not equal to any $f_n$ in the list?',
    answer: '$g$ and $f_n$ disagree at input $n$.',
    wrong: ['$g$ is not a function $\\mathbb{N} \\to \\{0,1\\}$.', '$g$ disagrees with every $f_n$ at every input.', 'The list was assumed to be finite.'],
    explain: 'For each $n$: $g(n) \\ne f_n(n)$, so $g \\ne f_n$. One disagreement per function is enough. $g$ is still a valid function $\\mathbb{N} \\to \\{0,1\\}$, which is the contradiction.',
  });
}

function orderProof12() {
  return order({
    prompt: 'Order the proof: if $A$ is uncountable and $B$ is countable, then $A - B$ is uncountable.',
    steps: [
      'Suppose, for contradiction, that $A - B$ is countable.',
      '$A \\cap B \\subseteq B$, and a subset of a countable set is countable.',
      '$A = (A - B) \\cup (A \\cap B)$.',
      'A union of two countable sets is countable, so $A$ is countable.',
      'This contradicts $A$ being uncountable, so $A - B$ is uncountable.',
    ],
    explain: 'Proof by contradiction: split $A$ into the part outside $B$ and the part inside $B$; both countable would make $A$ countable.',
  });
}

function orderProof15() {
  return order({
    prompt: 'Order the proof that $2^{\\mathbb{N}}$ (all functions $\\mathbb{N} \\to \\{0,1\\}$) is uncountable.',
    steps: [
      'Suppose, for contradiction, $2^{\\mathbb{N}}$ is countable: list it as $f_1, f_2, f_3, \\dots$',
      'Define $g: \\mathbb{N} \\to \\{0,1\\}$ by $g(n) = 1 - f_n(n)$.',
      '$g \\in 2^{\\mathbb{N}}$, so $g = f_k$ for some $k$.',
      'But $g(k) = 1 - f_k(k) \\ne f_k(k)$, so $g \\ne f_k$.',
      'Contradiction: the list misses $g$, so $2^{\\mathbb{N}}$ is uncountable.',
    ],
    explain: 'Assume a complete list, build $g$ by flipping the diagonal, observe $g$ is missing.',
  });
}

function bijection() {
  const c = pick([
    { q: 'Which function is a one-to-one correspondence from $\\mathbb{Z}_{\\ge 0}$ to $\\mathbb{Z}$?', a: '$f(n) = \\frac{n}{2}$ if $n$ is even, $-\\frac{n+1}{2}$ if $n$ is odd', w: ['$f(n) = n - 5$', '$f(n) = \\lfloor n/2 \\rfloor$', '$f(n) = (-1)^n n$'], e: '$0, 1, 2, 3, 4, \\dots \\mapsto 0, -1, 1, -2, 2, \\dots$: every integer exactly once. $(-1)^n n$ misses positive odd numbers; $n - 5$ misses everything below $-5$.' },
    { q: 'Which shows the set $E$ of even integers is countable?', a: '$h: \\mathbb{Z} \\to E$, $h(n) = 2n$ is a one-to-one correspondence, and $\\mathbb{Z}$ is countable.', w: ['$E \\subseteq \\mathbb{Z}$ and $E$ is infinite.', '$E$ has half as many elements as $\\mathbb{Z}$.', '$h(n) = n^2$ maps $\\mathbb{Z}$ onto $E$.'], e: 'A one-to-one correspondence with a countable set makes $E$ countable. ($E \\subseteq \\mathbb{Z}$ also works, via "subsets of countable sets are countable", but "infinite" alone proves nothing.)' },
    { q: 'What does "$A$ is countably infinite" mean?', a: 'There is a one-to-one correspondence between $A$ and $\\mathbb{Z}^+$.', w: ['$A$ is a subset of $\\mathbb{N}$.', '$A$ is infinite and has no largest element.', '$A$ can be counted in finite time.'], e: 'Countably infinite = same cardinality as $\\mathbb{Z}^+$: its elements can be listed $a_1, a_2, a_3, \\dots$' },
  ]);
  return mc({ prompt: c.q, answer: c.a, wrong: c.w, explain: c.e });
}

export default {
  id: 'countability',
  title: 'Countability',
  chapter: 6,
  sheet: [12, 15],
  blurb: 'Countable or not, A − B uncountable, and Cantor\'s diagonal argument for 2^ℕ.',
  kinds: {
    classify: { label: 'Countable or not?', gen: classify },
    fact: { label: 'True facts', gen: fact },
    diagonal: { label: 'Build the diagonal', gen: diagonal },
    whyDiagonal: { label: 'Why the diagonal works', gen: whyDiagonal },
    orderProof12: { label: 'Proof: A − B uncountable', gen: orderProof12 },
    orderProof15: { label: 'Proof: 2^ℕ uncountable', gen: orderProof15 },
    bijection: { label: 'Correspondences', gen: bijection },
  },
};
