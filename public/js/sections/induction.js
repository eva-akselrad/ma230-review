// Sheet problem 2 (and 4d): proof by mathematical induction.
import { int, pick, shuffle } from '../core/rng.js';
import { Frac } from '../core/frac.js';
import { mc, num, order, tf, $ } from '../core/q.js';

const R = String.raw;

/*
 * Each identity: LHS as written with "…", the general term, the right side as a function of a variable,
 * a wrong-but-tempting RHS for k+1, and the algebra of the inductive step.
 * lhsVal / rhsVal compute exact values for checks.
 */
const IDS = [
  {
    n0: 1, lhs: (v) => R`2 + 4 + 6 + \cdots + 2${v}`, term: (v) => R`2(${v})`, termK1: R`2(k+1)`,
    rhs: (v) => R`${v}^2 + ${v}`, rhsK1: R`(k+1)^2 + (k+1)`, badK1: [R`k^2 + k + 1`, R`(k+1)^2 + k`],
    step: [R`(k^2 + k) + 2(k+1)`, R`k^2 + 3k + 2`, R`(k+1)^2 + (k+1)`],
    lhsVal: (n) => n * (n + 1), rhsVal: (n) => n * n + n, f: (i) => 2 * i,
  },
  {
    n0: 0, lhs: (v) => R`1 + 2 + 2^2 + \cdots + 2^{${v}}`, term: (v) => R`2^{${v}}`, termK1: R`2^{k+1}`,
    rhs: (v) => R`2^{${v}+1} - 1`, rhsK1: R`2^{k+2} - 1`, badK1: [R`2^{k+1} - 1`, R`2^{k+1}`],
    step: [R`(2^{k+1} - 1) + 2^{k+1}`, R`2\cdot 2^{k+1} - 1`, R`2^{k+2} - 1`],
    rhsVal: (n) => 2 ** (n + 1) - 1, f: (i) => 2 ** i,
  },
  {
    n0: 1, lhs: (v) => R`1 + 2 + 3 + \cdots + ${v}`, term: (v) => v, termK1: R`(k+1)`,
    rhs: (v) => R`\frac{${v}(${v}+1)}{2}`, rhsK1: R`\frac{(k+1)(k+2)}{2}`, badK1: [R`\frac{k(k+1)}{2} + 1`, R`\frac{(k+1)k}{2}`],
    step: [R`\frac{k(k+1)}{2} + (k+1)`, R`\frac{k(k+1) + 2(k+1)}{2}`, R`\frac{(k+1)(k+2)}{2}`],
    rhsVal: (n) => (n * (n + 1)) / 2, f: (i) => i,
  },
  {
    n0: 1, lhs: (v) => R`1 + 3 + 5 + \cdots + (2${v}-1)`, term: (v) => R`(2${v}-1)`, termK1: R`(2k+1)`,
    rhs: (v) => R`${v}^2`, rhsK1: R`(k+1)^2`, badK1: [R`k^2 + 1`, R`k^2 + 2k`],
    step: [R`k^2 + (2k+1)`, R`k^2 + 2k + 1`, R`(k+1)^2`],
    rhsVal: (n) => n * n, f: (i) => 2 * i - 1,
  },
  {
    n0: 1, lhs: (v) => R`1^2 + 2^2 + \cdots + ${v}^2`, term: (v) => R`${v}^2`, termK1: R`(k+1)^2`,
    rhs: (v) => R`\frac{${v}(${v}+1)(2${v}+1)}{6}`, rhsK1: R`\frac{(k+1)(k+2)(2k+3)}{6}`, badK1: [R`\frac{(k+1)(k+2)(2k+1)}{6}`, R`\frac{k(k+1)(2k+1)}{6} + 1`],
    step: [R`\frac{k(k+1)(2k+1)}{6} + (k+1)^2`, R`\frac{(k+1)\left[k(2k+1) + 6(k+1)\right]}{6}`, R`\frac{(k+1)(2k^2+7k+6)}{6}`, R`\frac{(k+1)(k+2)(2k+3)}{6}`],
    rhsVal: (n) => (n * (n + 1) * (2 * n + 1)) / 6, f: (i) => i * i,
  },
  {
    n0: 1, lhs: (v) => R`1\cdot 2 + 2\cdot 3 + \cdots + ${v}(${v}+1)`, term: (v) => R`${v}(${v}+1)`, termK1: R`(k+1)(k+2)`,
    rhs: (v) => R`\frac{${v}(${v}+1)(${v}+2)}{3}`, rhsK1: R`\frac{(k+1)(k+2)(k+3)}{3}`, badK1: [R`\frac{k(k+1)(k+2)}{3} + 1`, R`\frac{(k+1)(k+2)(k+2)}{3}`],
    step: [R`\frac{k(k+1)(k+2)}{3} + (k+1)(k+2)`, R`\frac{(k+1)(k+2)(k+3)}{3}`],
    rhsVal: (n) => (n * (n + 1) * (n + 2)) / 3, f: (i) => i * (i + 1),
  },
  {
    n0: 0, lhs: (v) => R`1 + 3 + 3^2 + \cdots + 3^{${v}}`, term: (v) => R`3^{${v}}`, termK1: R`3^{k+1}`,
    rhs: (v) => R`\frac{3^{${v}+1} - 1}{2}`, rhsK1: R`\frac{3^{k+2} - 1}{2}`, badK1: [R`\frac{3^{k+1} - 1}{2}`, R`\frac{3^{k+2} - 1}{3}`],
    step: [R`\frac{3^{k+1} - 1}{2} + 3^{k+1}`, R`\frac{3\cdot 3^{k+1} - 1}{2}`, R`\frac{3^{k+2} - 1}{2}`],
    rhsVal: (n) => (3 ** (n + 1) - 1) / 2, f: (i) => 3 ** i,
  },
  {
    n0: 1, lhs: (v) => R`1 + 4 + 7 + \cdots + (3${v}-2)`, term: (v) => R`(3${v}-2)`, termK1: R`(3k+1)`,
    rhs: (v) => R`\frac{${v}(3${v}-1)}{2}`, rhsK1: R`\frac{(k+1)(3k+2)}{2}`, badK1: [R`\frac{(k+1)(3k-1)}{2}`, R`\frac{k(3k-1)}{2} + 1`],
    step: [R`\frac{k(3k-1)}{2} + (3k+1)`, R`\frac{3k^2 + 5k + 2}{2}`, R`\frac{(k+1)(3k+2)}{2}`],
    rhsVal: (n) => (n * (3 * n - 1)) / 2, f: (i) => 3 * i - 2,
  },
  {
    n0: 1, lhs: (v) => R`1^3 + 2^3 + \cdots + ${v}^3`, term: (v) => R`${v}^3`, termK1: R`(k+1)^3`,
    rhs: (v) => R`\left(\frac{${v}(${v}+1)}{2}\right)^2`, rhsK1: R`\left(\frac{(k+1)(k+2)}{2}\right)^2`, badK1: [R`\left(\frac{k(k+1)}{2}\right)^2 + 1`, R`\left(\frac{(k+1)(k+2)}{2}\right)^3`],
    step: [R`\frac{k^2(k+1)^2}{4} + (k+1)^3`, R`\frac{(k+1)^2(k^2 + 4k + 4)}{4}`, R`\left(\frac{(k+1)(k+2)}{2}\right)^2`],
    rhsVal: (n) => ((n * (n + 1)) / 2) ** 2, f: (i) => i ** 3,
  },
  {
    n0: 1, lhs: (v) => R`\frac{1}{1\cdot 2} + \frac{1}{2\cdot 3} + \cdots + \frac{1}{${v}(${v}+1)}`, term: (v) => R`\frac{1}{${v}(${v}+1)}`, termK1: R`\frac{1}{(k+1)(k+2)}`,
    rhs: (v) => R`\frac{${v}}{${v}+1}`, rhsK1: R`\frac{k+1}{k+2}`, badK1: [R`\frac{k+1}{k+1}`, R`\frac{k}{k+1} + 1`],
    step: [R`\frac{k}{k+1} + \frac{1}{(k+1)(k+2)}`, R`\frac{k(k+2) + 1}{(k+1)(k+2)}`, R`\frac{(k+1)^2}{(k+1)(k+2)}`, R`\frac{k+1}{k+2}`],
    rhsFrac: (n) => new Frac(n, n + 1), fFrac: (i) => new Frac(1, i * (i + 1)),
  },
];

const at = (id, v) => id.lhs(v);
const P = (id, v) => R`${id.lhs(v)} = ${id.rhs(v)}`;
const PK1 = (id) => R`${id.lhs('(k+1)').replace(/\(k\+1\)\(\(k\+1\)\+1\)/g, '(k+1)(k+2)')} = ${id.rhsK1}`;

function baseCase() {
  const id = pick(IDS);
  const n0 = id.n0;
  const val = (n) => (id.rhsFrac ? id.rhsFrac(n).tex() : `${id.rhsVal(n)}`);
  const firstTerm = (n) => (id.fFrac ? id.fFrac(n).tex() : `${id.f(n)}`);
  return mc({
    prompt: `To prove $${P(id, 'n')}$ for all integers $n \\ge ${n0}$, the base case checks:`,
    answer: `$P(${n0})$: the left side is just $${firstTerm(n0)}$, and the right side is $${val(n0)}$`,
    wrong: [
      `$P(${n0 + 1})$: the left side is $${firstTerm(n0)} + ${firstTerm(n0 + 1)}$, and the right side is $${val(n0 + 1)}$`,
      `$P(k)$ for some integer $k \\ge ${n0}$`,
      `$P(${n0}) \\Rightarrow P(${n0 + 1})$`,
      n0 === 1 ? `$P(0)$: both sides are $0$` : `$P(1)$: the left side is $${firstTerm(0)} + ${firstTerm(1)}$, and the right side is $${val(1)}$`,
    ],
    explain: `The base case is the smallest $n$ the claim covers, $n = ${n0}$. When $n = ${n0}$ the sum on the left has only one term, $${firstTerm(n0)}$, and the right side is $${val(n0)}$. They match, so $P(${n0})$ is true.`,
  });
}

function hypothesis() {
  const id = pick(IDS);
  return mc({
    prompt: `In proving $${P(id, 'n')}$ for all $n \\ge ${id.n0}$, what is the **inductive hypothesis**?`,
    answer: `Suppose that for some integer $k \\ge ${id.n0}$, $${P(id, 'k')}$.`,
    wrong: [
      `Suppose that for all integers $k \\ge ${id.n0}$, $${P(id, 'k')}$.`,
      `Show that $${PK1(id)}$.`,
      `Suppose that $${PK1(id)}$.`,
    ],
    explain: `You assume the statement for **one** arbitrary $k$ (that is $P(k)$), then use it to prove $P(k+1)$. Assuming it "for all $k$" is assuming the very thing you're trying to prove. $P(k+1)$ is the goal, not the assumption.`,
  });
}

function goal() {
  const id = pick(IDS);
  const left = id.lhs('(k+1)').replace(/\(k\+1\)\(\(k\+1\)\+1\)/g, '(k+1)(k+2)');
  return mc({
    prompt: `Proving $${P(id, 'n')}$: after assuming $P(k)$, what must you **show**?`,
    answer: $(R`${left} = ${id.rhsK1}`),
    wrong: [...id.badK1.map((b) => $(R`${left} = ${b}`)), $(P(id, 'k'))],
    explain: `The goal is $P(k+1)$: replace **every** $n$ with $(k+1)$, on both sides. So the right side becomes $${id.rhsK1}$. A common mistake is to only change part of the right side.`,
  });
}

function nextTerm() {
  const id = pick(IDS);
  const left = id.lhs('(k+1)').replace(/\(k\+1\)\(\(k\+1\)\+1\)/g, '(k+1)(k+2)');
  const wrongs = IDS.filter((x) => x !== id).map((x) => $(x.termK1));
  return mc({
    prompt: `In the inductive step for $${P(id, 'n')}$, you write $$${left} = \\big(${at(id, 'k')}\\big) + \\underline{\\quad?\\quad}$$`,
    answer: $(id.termK1),
    wrong: [$(id.term('k')), ...shuffle(wrongs)],
    explain: `The sum up to $k+1$ is the sum up to $k$ plus the $(k+1)$st term, $${id.termK1}$. Then the inductive hypothesis replaces the bracket with $${id.rhs('k')}$.`,
  });
}

function algebra() {
  const id = pick(IDS);
  const [first, ...rest] = id.step;
  const ans = rest[rest.length - 1];
  return mc({
    prompt: `By the inductive hypothesis, the left side of $P(k+1)$ equals $$${first}.$$ What does this simplify to (which finishes the proof)?`,
    answer: $(ans),
    wrong: id.badK1.map($).concat([$(id.rhs('k'))]),
    explain: `$$${id.step.join(' = ')}$$ That's the right side of $P(k+1)$, so $P(k) \\Rightarrow P(k+1)$.`,
  });
}

function orderProof() {
  const id = pick(IDS.filter((x) => x.step.length <= 3));
  const left = id.lhs('(k+1)').replace(/\(k\+1\)\(\(k\+1\)\+1\)/g, '(k+1)(k+2)');
  const steps = [
    `Base case: check $P(${id.n0})$; both sides are equal.`,
    `Suppose $${P(id, 'k')}$ for some integer $k \\ge ${id.n0}$.`,
    `We must show $${left} = ${id.rhsK1}$.`,
    `Split off the last term: $\\big(${at(id, 'k')}\\big) + ${id.termK1}$.`,
    `Use the inductive hypothesis: $= ${id.step[0]}$.`,
    `Simplify: $= ${id.step[id.step.length - 1]}$, the right side of $P(k+1)$.`,
    `So $P(n)$ holds for all integers $n \\ge ${id.n0}$ by induction.`,
  ];
  return order({
    prompt: `Put the proof of $${P(id, 'n')}$ in order.`,
    steps,
    explain: 'Base case, then hypothesis $P(k)$, then state the goal $P(k+1)$, split off the last term, apply the hypothesis, simplify, conclude.',
  });
}

function checkValue() {
  const id = pick(IDS.filter((x) => x.f));
  const n = int(id.n0 + 2, id.n0 + 6);
  const terms = [];
  for (let i = id.n0; i <= n; i++) terms.push(id.f(i));
  const total = terms.reduce((s, x) => s + x, 0);
  return num({
    prompt: `The formula says $${id.lhs('n')} = ${id.rhs('n')}$. Check it at $n = ${n}$: what is $\\sum_{i=${id.n0}}^{${n}} ${id.term('i')}$?`,
    answer: total,
    explain: `Adding directly: $${terms.join(' + ')} = ${total}$. The formula gives $${id.rhsVal(n)}$ at $n = ${n}$. They agree, as they should.`,
  });
}

// b^(k+1) - 1 = b(b^k - 1) + (b - 1): the key move in divisibility proofs.
function divisibility() {
  const b = int(3, 9);
  const d = b - 1;
  const v = pick([0, 1]);
  if (v === 0) {
    return num({
      prompt: `Proving $${d} \\mid ${b}^n - 1$ for all $n \\ge 0$. In the inductive step we write $$${b}^{k+1} - 1 = ${b}\\left(${b}^k - 1\\right) + \\underline{\\quad?\\quad}$$ What number goes in the blank?`,
      answer: d,
      explain: `$${b}(${b}^k - 1) = ${b}^{k+1} - ${b}$, so we need to add back $${b} - 1 = ${d}$. By the hypothesis $${d} \\mid ${b}^k - 1$, and $${d} \\mid ${d}$, so $${d}$ divides the sum.`,
    });
  }
  return mc({
    prompt: `Proving $${d} \\mid ${b}^n - 1$ by induction. Given $${b}^k - 1 = ${d}m$ for some integer $m$, which expression shows $${b}^{k+1} - 1$ is a multiple of $${d}$?`,
    answer: $(R`${d}(${b}m + 1)`),
    wrong: [$(R`${d}(${b}m)`), $(R`${d}(m + 1)`), $(R`${d}(${b}m - 1)`), $(R`${b}(${d}m + 1)`)],
    explain: `$${b}^{k+1} - 1 = ${b}\\cdot ${b}^k - 1 = ${b}(${d}m + 1) - 1 = ${d * b}m + ${d} = ${d}(${b}m + 1)$.`,
  });
}

const CONCEPTS = [
  {
    q: 'A proof shows $P(k) \\Rightarrow P(k+1)$ for every $k \\ge 1$, but never checks $P(1)$. What can you conclude?',
    a: 'Nothing about $P(n)$: without a base case, the chain never starts.',
    w: ['$P(n)$ is true for all $n \\ge 1$.', '$P(n)$ is true for all $n \\ge 2$.', '$P(1)$ must be false.'],
    e: 'Example: $P(n)$: "$n = n + 1$". Then $P(k) \\Rightarrow P(k+1)$ holds (add 1 to both sides), but $P(n)$ is never true. Both parts are required.',
  },
  {
    q: 'In ordinary induction, the inductive step proves:',
    a: 'If $P(k)$ is true for an arbitrary $k \\ge n_0$, then $P(k+1)$ is true.',
    w: ['$P(k)$ is true for all $k \\ge n_0$.', '$P(k+1)$ is true for all $k$.', 'If $P(k+1)$ is true, then $P(k)$ is true.'],
    e: 'It is an implication: $P(k) \\Rightarrow P(k+1)$. Base case plus this implication gives every $n \\ge n_0$, like dominoes.',
  },
  {
    q: 'When do you need **strong** induction instead of ordinary induction?',
    a: 'When proving $P(k+1)$ needs more than just $P(k)$, e.g. $P(k-1)$ too.',
    w: ['Whenever the statement involves a sum.', 'Whenever the base case is $n = 0$.', 'Whenever the statement is an inequality.'],
    e: 'Recurrences like $a_k = 5a_{k-1} - 6a_{k-2}$ refer back two steps, so the hypothesis must cover all earlier values (and you need two base cases).',
  },
  {
    q: 'Base case $P(1)$ checked. Inductive step: "Assume $P(n)$ true for all $n$. Then $P(k+1)$ is true." What is wrong?',
    a: 'It assumes what it is trying to prove (circular).',
    w: ['Nothing, this is a valid proof.', 'The base case should be $P(0)$.', 'It should assume $P(k+1)$ and prove $P(k)$.'],
    e: 'The hypothesis must be about one arbitrary $k$, not "all $n$".',
  },
  {
    q: 'You want to prove $P(n)$ for all $n \\ge 0$. Your base case should be:',
    a: '$P(0)$',
    w: ['$P(1)$', '$P(k)$', '$P(-1)$'],
    e: 'The base case is the first value in the range you claim.',
  },
  {
    q: 'Which statement is the **contrapositive** of "if $A \\subseteq B$, then $B^c \\subseteq A^c$"?',
    a: 'If $B^c \\not\\subseteq A^c$, then $A \\not\\subseteq B$.',
    w: ['If $B^c \\subseteq A^c$, then $A \\subseteq B$.', 'If $A \\not\\subseteq B$, then $B^c \\not\\subseteq A^c$.', 'If $A \\subseteq B$, then $A^c \\subseteq B^c$.'],
    e: 'The contrapositive of $p \\Rightarrow q$ is $\\neg q \\Rightarrow \\neg p$. It is logically equivalent; the converse and inverse are not.',
  },
  {
    q: 'In proving $2^n > n^2$ for all $n \\ge 5$, why is the base case $n = 5$ and not $n = 1$?',
    a: 'The inequality is false for $n = 2, 3, 4$, so it can only start at 5.',
    w: ['Any base case works; 5 is just convenient.', 'Induction always starts at 5 for inequalities.', 'Because $2^1 = 1^2 \\cdot 2$.'],
    e: '$2^2 = 4 = 2^2$, $2^3 = 8 < 9$, $2^4 = 16 = 4^2$. At $n = 5$: $32 > 25$. The base case is where the claim actually starts being true.',
  },
];

function concept() {
  const c = pick(CONCEPTS);
  return mc({ prompt: c.q, answer: c.a, wrong: c.w, explain: c.e });
}

// A wrong closed form: does it hold at n0? Find the first n where it fails.
function falseClaim() {
  const id = pick(IDS.filter((x) => x.f));
  const tweaks = [
    { tex: (v) => R`${id.rhs(v)} + (${v} - ${id.n0})(${v} - ${id.n0 + 1})`, val: (n) => id.rhsVal(n) + (n - id.n0) * (n - id.n0 - 1), first: id.n0 + 2 },
    { tex: (v) => R`${id.rhs(v)} + (${v} - ${id.n0})`, val: (n) => id.rhsVal(n) + (n - id.n0), first: id.n0 + 1 },
  ];
  const t = pick(tweaks);
  const vals = [];
  for (let n = id.n0; n <= t.first; n++) {
    let s = 0; for (let i = id.n0; i <= n; i++) s += id.f(i);
    vals.push(`n=${n}: \\text{sum}=${s},\\ \\text{formula}=${t.val(n)}`);
  }
  return num({
    prompt: `Someone claims $${id.lhs('n')} = ${t.tex('n')}$ for all $n \\ge ${id.n0}$. What is the **smallest** $n$ where the claim fails?`,
    answer: t.first,
    explain: `Test values in order:\n\n$$\\begin{aligned}${vals.join(R`\\`)}\\end{aligned}$$\n\nIt first fails at $n = ${t.first}$. Passing a few small cases never proves a formula; that's why we need induction.`,
  });
}

export default {
  id: 'induction',
  title: 'Proof by induction',
  chapter: 5,
  sheet: [2],
  blurb: 'Base case, inductive hypothesis, the goal P(k+1), and the algebra in between.',
  kinds: {
    baseCase: { label: 'Base case', gen: baseCase },
    hypothesis: { label: 'Inductive hypothesis', gen: hypothesis },
    goal: { label: 'What to show', gen: goal },
    nextTerm: { label: 'The (k+1)st term', gen: nextTerm },
    algebra: { label: 'Inductive-step algebra', gen: algebra },
    orderProof: { label: 'Order the proof', gen: orderProof },
    checkValue: { label: 'Check a value', gen: checkValue },
    divisibility: { label: 'Divisibility proofs', gen: divisibility },
    concept: { label: 'How induction works', gen: concept },
    falseClaim: { label: 'Spot a false formula', gen: falseClaim },
  },
};
