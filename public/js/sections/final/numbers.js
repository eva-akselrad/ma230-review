// Final problems 5, 6, 7: divisibility proofs, div and mod, rational and irrational numbers.
import { int, pick, chance } from '../../core/rng.js';
import { mc, tf, num, list, order, $ } from '../../core/q.js';

const divides = (a, b) => a !== 0 && b % a === 0;
const fdiv = (n, d) => Math.floor(n / d);
const fmod = (n, d) => ((n % d) + d) % d;

/* ---------- Problem 5: divisibility statements, checked by brute force ---------- */
const STATEMENTS = [
  { s: 'if $ab \\mid c$, then $a \\mid c$ and $b \\mid c$', t: (a, b, c) => !divides(a * b, c) || (divides(a, c) && divides(b, c)), proof: 'Suppose $ab \\mid c$, so $c = abk$ for some integer $k$. Then $c = a(bk)$ with $bk \\in \\mathbb{Z}$, so $a \\mid c$; and $c = b(ak)$, so $b \\mid c$.' },
  { s: 'if $a \\mid (b + c)$, then $a \\mid b$ or $a \\mid c$', t: (a, b, c) => !divides(a, b + c) || divides(a, b) || divides(a, c) },
  { s: 'if $a \\mid b$ and $a \\mid c$, then $a \\mid (b + c)$', t: (a, b, c) => !(divides(a, b) && divides(a, c)) || divides(a, b + c), proof: '$b = ak$ and $c = al$ for integers $k, l$. Then $b + c = a(k + l)$, so $a \\mid (b + c)$.' },
  { s: 'if $a \\mid b$ and $b \\mid c$, then $a \\mid c$', t: (a, b, c) => !(divides(a, b) && divides(b, c)) || divides(a, c), proof: '$b = ak$ and $c = bl$, so $c = a(kl)$ and $a \\mid c$.' },
  { s: 'if $a \\mid bc$, then $a \\mid b$ or $a \\mid c$', t: (a, b, c) => !divides(a, b * c) || divides(a, b) || divides(a, c) },
  { s: 'if $a \\mid b$, then $a \\mid bc$', t: (a, b, c) => !divides(a, b) || divides(a, b * c), proof: '$b = ak$, so $bc = a(kc)$ and $a \\mid bc$.' },
  { s: 'if $a \\mid c$ and $b \\mid c$, then $ab \\mid c$', t: (a, b, c) => !(divides(a, c) && divides(b, c)) || divides(a * b, c) },
  { s: 'if $a \\mid b$, then $a^2 \\mid b^2$', t: (a, b) => !divides(a, b) || divides(a * a, b * b), proof: '$b = ak$, so $b^2 = a^2k^2$ and $a^2 \\mid b^2$.' },
  { s: 'if $a \\mid b$ and $a \\mid c$, then $a \\mid (2b - 3c)$', t: (a, b, c) => !(divides(a, b) && divides(a, c)) || divides(a, 2 * b - 3 * c), proof: '$b = ak$, $c = al$, so $2b - 3c = a(2k - 3l)$.' },
  { s: 'if $a \\mid (b - c)$ and $a \\mid c$, then $a \\mid b$', t: (a, b, c) => !(divides(a, b - c) && divides(a, c)) || divides(a, b), proof: '$b - c = ak$ and $c = al$, so $b = (b - c) + c = a(k + l)$.' },
  { s: 'if $a \\mid b^2$, then $a \\mid b$', t: (a, b) => !divides(a, b * b) || divides(a, b) },
];
const R = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6, 8, 9, 10, 12];
function counterexampleOf(st) {
  for (const a of R) for (const b of R) for (const c of R) if (!st.t(a, b, c)) return [a, b, c];
  return null;
}

function divTrueFalse() {
  const st = pick(STATEMENTS);
  const ce = counterexampleOf(st);
  return tf({
    prompt: `True or false? For all integers $a$, $b$ and $c$ (with $a, b \\ne 0$), ${st.s}.`,
    truth: !ce, labels: ['True: prove it', 'False: counterexample'],
    explain: ce ? `False. Counterexample: $a = ${ce[0]}$, $b = ${ce[1]}$, $c = ${ce[2]}$. The hypothesis holds but the conclusion doesn't.` : `True. ${st.proof}`,
  });
}

function divCounterexample() {
  const falses = STATEMENTS.filter((s) => counterexampleOf(s));
  const st = pick(falses);
  const good = [], bad = [];
  for (let i = 0; i < 400 && (good.length < 1 || bad.length < 6); i++) {
    const t = [pick(R), pick(R), pick(R)];
    (st.t(...t) ? bad : good).push(t);
  }
  const ans = good[0] || counterexampleOf(st);
  const fmt = ([a, b, c]) => `$a = ${a},\\ b = ${b},\\ c = ${c}$`;
  return mc({
    prompt: `The statement "for all integers $a, b, c$: ${st.s}" is false. Which choice is a counterexample?`,
    answer: fmt(ans), wrong: bad.map(fmt),
    explain: `With ${fmt(ans)} the "if" part is true and the "then" part is false. The other choices either fail the hypothesis or satisfy the conclusion, so they prove nothing.`,
  });
}

function divProofStep() {
  const st = pick(STATEMENTS.filter((s) => s.proof));
  return order({
    prompt: `Order the direct proof: for all integers $a, b, c$, ${st.s}.`,
    steps: proofSteps(st),
    explain: st.proof,
  });
}
function proofSteps(st) {
  const sentences = st.proof.split(/(?<=\.)\s+/).filter(Boolean);
  const out = [`Let $a$, $b$, $c$ be any integers, and assume the hypothesis.`, ...sentences, 'This is what we needed to show, by the definition of divisibility.'];
  return out.length >= 3 ? out : [...out, 'Done.'];
}

function dividesCheck() {
  const a = int(2, 15);
  const yes = chance(0.5);
  let b; do { b = int(-200, 400); } while (divides(a, b) !== yes || b === 0);
  return tf({
    prompt: `Does $${a} \\mid ${b}$?`,
    truth: yes, labels: ['Yes', 'No'],
    explain: yes ? `Yes: $${b} = ${a} \\cdot ${b / a}$.` : `No: $${b} = ${a} \\cdot ${fdiv(b, a)} + ${fmod(b, a)}$, remainder $${fmod(b, a)} \\ne 0$.`,
  });
}

/* ---------- Problem 6: div and mod ---------- */
function divMod() {
  const d = pick([3, 4, 5, 6, 7, 8, 9, 11, 12, 40]);
  const kind = pick(['div', 'mod', 'mod', 'div', 'small', 'neg']);
  let n = int(10, 200);
  if (kind === 'small') n = int(1, d - 1);
  if (kind === 'neg') n = -int(1, 60);
  const which = kind === 'small' || kind === 'neg' ? pick(['div', 'mod']) : kind;
  const q = fdiv(n, d), r = fmod(n, d);
  return num({
    prompt: `Evaluate $${n} \\ \\mathrm{${which}}\\ ${d}$.`,
    answer: which === 'div' ? q : r,
    explain: `Write $n = dq + r$ with $0 \\le r < d$: $${n} = ${d} \\cdot (${q}) + ${r}$. So $${n}$ div $${d} = ${q}$ and $${n}$ mod $${d} = ${r}$.${n < 0 ? ' For negative $n$ the remainder is still between 0 and $d - 1$, so the quotient rounds down.' : ''}${n < d && n >= 0 ? ` When $n < d$, the quotient is 0 and the remainder is $n$ itself (sheet 6(c): $36$ div $40 = 0$, $36$ mod $40 = 36$).` : ''}`,
  });
}

function divModPair() {
  const d = int(3, 12), n = int(20, 150);
  return list({
    prompt: `Find $${n}$ div $${d}$ and $${n}$ mod $${d}$, in that order.`,
    answer: [fdiv(n, d), fmod(n, d)],
    explain: `$${n} = ${d} \\cdot ${fdiv(n, d)} + ${fmod(n, d)}$.`,
  });
}

function modWord() {
  const kind = pick(['day', 'clock', 'reverse']);
  if (kind === 'day') {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const start = int(0, 6), k = int(20, 400);
    return mc({
      prompt: `Today is ${days[start]}. What day of the week is it ${k} days from now?`,
      answer: days[(start + k) % 7], wrong: days,
      explain: `$${k}$ mod $7 = ${k % 7}$, so move ${k % 7} day${k % 7 === 1 ? '' : 's'} forward from ${days[start]}: ${days[(start + k) % 7]}.`,
    });
  }
  if (kind === 'clock') {
    const h = int(1, 12), k = int(13, 200);
    const r = ((h - 1 + k) % 12) + 1;
    return num({ prompt: `It is ${h} o'clock. What hour does a 12-hour clock show ${k} hours later?`, answer: r, explain: `$${k}$ mod $12 = ${k % 12}$; ${h} + ${k % 12} wraps to ${r}.` });
  }
  const d = int(3, 9), q = int(2, 20), r = int(0, d - 1);
  return num({
    prompt: `An integer $n$ has $n$ div $${d} = ${q}$ and $n$ mod $${d} = ${r}$. What is $n$?`,
    answer: d * q + r, explain: `$n = dq + r = ${d} \\cdot ${q} + ${r} = ${d * q + r}$.`,
  });
}

/* ---------- Problem 7: rational and irrational ---------- */
const IRR = [
  { s: 'The positive square root of a positive irrational number is irrational.', t: true, e: 'Contrapositive: if $\\sqrt{x} = p/q$ is rational, then $x = p^2/q^2$ is rational.' },
  { s: 'The sum of any two positive irrational numbers is irrational.', t: false, e: '$\\sqrt{2}$ and $2 - \\sqrt{2}$ are both positive and irrational, but their sum is $2$.' },
  { s: 'The sum of an irrational number and a rational number is irrational.', t: true, e: 'Suppose $x$ is irrational, $r$ rational, and $x + r = s$ is rational. Then $x = s - r$ is a difference of rationals, so rational: contradiction.' },
  { s: 'The product of two irrational numbers is irrational.', t: false, e: '$\\sqrt{2} \\cdot \\sqrt{2} = 2$.' },
  { s: 'The product of a nonzero rational number and an irrational number is irrational.', t: true, e: 'If $r x = s$ with $r \\ne 0$ and $s$ rational, then $x = s / r$ would be rational.' },
  { s: 'The product of a rational number and an irrational number is irrational.', t: false, e: '$0 \\cdot \\sqrt{2} = 0$ is rational. (With "nonzero rational" it would be true.)' },
  { s: 'The square of an irrational number is irrational.', t: false, e: '$(\\sqrt{2})^2 = 2$.' },
  { s: 'The sum of two rational numbers is rational.', t: true, e: '$\\frac{a}{b} + \\frac{c}{d} = \\frac{ad + bc}{bd}$, integers over a nonzero integer.' },
  { s: 'The reciprocal of an irrational number is irrational.', t: true, e: 'If $1/x = p/q$ then $x = q/p$ would be rational.' },
  { s: 'The difference of two irrational numbers is irrational.', t: false, e: '$\\sqrt{2} - \\sqrt{2} = 0$.' },
  { s: 'The quotient of two rational numbers (divisor nonzero) is rational.', t: true, e: '$\\frac{a/b}{c/d} = \\frac{ad}{bc}$ with $bc \\ne 0$.' },
];
function irrationalTF() {
  const it = pick(IRR);
  return tf({ prompt: `True or false? ${it.s}`, truth: it.t, labels: ['True: prove it', 'False: counterexample'], explain: it.e });
}

function isRational() {
  const kind = pick(['sqrt', 'list']);
  if (kind === 'sqrt') {
    const n = int(2, 150);
    const sq = Number.isInteger(Math.sqrt(n));
    return tf({ prompt: `Is $\\sqrt{${n}}$ rational?`, truth: sq, labels: ['Rational', 'Irrational'], explain: sq ? `$\\sqrt{${n}} = ${Math.sqrt(n)}$.` : `${n} is not a perfect square, so $\\sqrt{${n}}$ is irrational.` });
  }
  const items = [
    ['0.\\overline{142857}', true, 'A repeating decimal is rational ($= \\tfrac17$).'], ['\\pi', false, 'π is irrational.'],
    ['\\sqrt{2} + 3', false, 'Irrational plus rational is irrational.'], ['\\frac{22}{7}', true, 'A ratio of integers.'],
    ['\\sqrt{2}\\cdot\\sqrt{8}', true, '$= \\sqrt{16} = 4$.'], ['3.14', true, '$= \\tfrac{314}{100}$.'],
    ['\\frac{\\sqrt{2}}{2}', false, 'Nonzero rational times irrational.'], ['(1 + \\sqrt{3})(1 - \\sqrt{3})', true, '$= 1 - 3 = -2$.'],
    ['0', true, '$0 = \\tfrac01$.'], ['\\sqrt{2} - \\sqrt{2}', true, '$= 0$.'],
  ];
  const [x, t, e] = pick(items);
  return tf({ prompt: `Is $${x}$ rational?`, truth: t, labels: ['Rational', 'Irrational'], explain: e });
}

function irrationalProof() {
  return order({
    prompt: 'Order the proof that the sum of an irrational number $x$ and a rational number $r$ is irrational.',
    steps: [
      'Suppose, for contradiction, that $x + r$ is rational: $x + r = \\frac{a}{b}$ with integers $a$, $b \\ne 0$.',
      'Since $r$ is rational, $r = \\frac{c}{d}$ with integers $c$, $d \\ne 0$.',
      'Then $x = \\frac{a}{b} - \\frac{c}{d} = \\frac{ad - bc}{bd}$.',
      '$ad - bc$ and $bd$ are integers and $bd \\ne 0$, so $x$ is rational.',
      'This contradicts $x$ being irrational, so $x + r$ is irrational.',
    ],
    explain: 'Proof by contradiction: assume the sum is rational and solve for $x$.',
  });
}

export const divisibility = {
  id: 'divisibility',
  title: 'Divisibility proofs',
  group: 'Number theory',
  sheet: [5],
  blurb: 'Prove from the definition (b = ak), or find a counterexample.',
  kinds: {
    divTrueFalse: { label: 'True or false?', gen: divTrueFalse },
    divCounterexample: { label: 'Pick the counterexample', gen: divCounterexample },
    divProofStep: { label: 'Order the proof', gen: divProofStep },
    dividesCheck: { label: 'Does a divide b?', gen: dividesCheck },
  },
};

export const divmod = {
  id: 'divmod',
  title: 'div and mod',
  group: 'Number theory',
  sheet: [6],
  blurb: 'n = dq + r with 0 ≤ r < d, including negatives and n < d.',
  kinds: {
    divMod: { label: 'Evaluate', gen: divMod },
    divModPair: { label: 'Both at once', gen: divModPair },
    modWord: { label: 'Word problems', gen: modWord },
  },
};

export const rational = {
  id: 'rational',
  title: 'Rational & irrational',
  group: 'Number theory',
  sheet: [7],
  blurb: 'Sums, products and roots of irrationals: prove or find the counterexample.',
  kinds: {
    irrationalTF: { label: 'True or false?', gen: irrationalTF },
    isRational: { label: 'Rational or not?', gen: isRational },
    irrationalProof: { label: 'Order the proof', gen: irrationalProof },
  },
};
