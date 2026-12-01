// Sheet problem 5: second-order linear homogeneous recurrences, a_k = A a_{k-1} + B a_{k-2}.
import { int, pick, chance, shuffle } from '../core/rng.js';
import { mc, num, list, order, $, plusTerm, coef } from '../core/q.js';

const R = String.raw;

/** Distinct integer roots r, s and constants C, D; or a repeated root. */
function makeRec(repeated = chance(0.2)) {
  const roots = [-3, -2, -1, 1, 2, 3, 4, 5];
  let r, s;
  if (repeated) { r = s = pick([2, 3, -2, 1]); }
  else { do { r = pick(roots); s = pick(roots); } while (r === s || r + s === 0); }
  if (!repeated && r < s) [r, s] = [s, r];
  const C = pick([1, 2, 3, 4, 5, -1, -2, -3]);
  const D = pick([1, 2, 3, -1, -2, -3, 4]);
  const A = r + s, B = -r * s; // a_k = A a_{k-1} + B a_{k-2}
  const a0 = repeated ? C : C + D;
  const a1 = repeated ? (C + D) * r : C * r + D * s;
  return { r, s, C, D, A, B, a0, a1, repeated };
}

const recTex = (x) => R`a_0 = ${x.a0},\ a_1 = ${x.a1},\ a_k = ${coef(x.A) === '' ? '' : coef(x.A)}a_{k-1} ${plusTerm(x.B, 'a_{k-2}')}`.replace('= 0a_{k-1} ', '= ');
const charTex = (A, B) => R`t^2 ${plusTerm(-A, 't')} ${B === 0 ? '' : plusTerm(-B, '')}= 0`.replace(/\s+/g, ' ');

function formula(x, C = x.C, D = x.D, r = x.r, s = x.s) {
  const pw = (b) => (b < 0 ? `(${b})^n` : b === 1 ? '' : `${b}^n`);
  if (x.repeated) {
    const inner = `${C} ${plusTerm(D, 'n')}`;
    return R`(${inner})${r === 1 ? '' : `\\cdot ${pw(r)}`}`;
  }
  const t1 = r === 1 ? `${C}` : `${coef(C)}${C === 1 || C === -1 ? '' : '\\cdot '}${pw(r)}`;
  const t2 = s === 1 ? `${D > 0 ? '+' : '-'} ${Math.abs(D)}` : `${D > 0 ? '+' : '-'} ${Math.abs(D) === 1 ? '' : `${Math.abs(D)}\\cdot `}${pw(s)}`;
  return `${t1} ${t2}`;
}

function value(x, n) {
  const N = BigInt(n);
  if (x.repeated) return (BigInt(x.C) + BigInt(x.D) * N) * BigInt(x.r) ** N;
  return BigInt(x.C) * BigInt(x.r) ** N + BigInt(x.D) * BigInt(x.s) ** N;
}

function charEq() {
  const x = makeRec();
  return mc({
    prompt: `What is the characteristic equation of $a_k = ${coef(x.A) === '' ? '' : coef(x.A)}a_{k-1} ${plusTerm(x.B, 'a_{k-2}')}$?`.replace('= 0a_{k-1} ', '= '),
    answer: $(charTex(x.A, x.B)),
    wrong: [$(charTex(-x.A, x.B)), $(charTex(x.A, -x.B)), $(charTex(-x.A, -x.B)), $(charTex(x.B, x.A))],
    explain: `Try $a_n = t^n$: $t^k = ${x.A}t^{k-1} + (${x.B})t^{k-2}$. Divide by $t^{k-2}$ and move everything to one side: $t^2 - (${x.A})t - (${x.B}) = 0$, i.e. $${charTex(x.A, x.B)}$. **Signs flip** when terms move to the left.`,
  });
}

function roots() {
  const x = makeRec(false);
  return list({
    prompt: `Find the roots of the characteristic equation for $a_k = ${coef(x.A) === '' ? '' : coef(x.A)}a_{k-1} ${plusTerm(x.B, 'a_{k-2}')}$.`.replace('= 0a_{k-1} ', '= '),
    answer: [x.r, x.s], ordered: false,
    placeholder: 'Both roots, separated by a comma',
    explain: `$${charTex(x.A, x.B)}$ factors as $(t ${plusTerm(-x.r, '')})(t ${plusTerm(-x.s, '')}) = 0$, so $t = ${x.r}$ or $t = ${x.s}$. (Check: roots add to $${x.A}$ and multiply to $${-x.B}$.)`,
  });
}

function generalForm() {
  const x = makeRec();
  const p = (b) => (b < 0 ? `(${b})` : `${b}`);
  const ans = x.repeated ? R`a_n = C\cdot ${p(x.r)}^n + D\cdot n\,${p(x.r)}^n` : R`a_n = C\cdot ${p(x.r)}^n + D\cdot ${p(x.s)}^n`;
  const wrong = x.repeated
    ? [R`a_n = C\cdot ${p(x.r)}^n + D\cdot ${p(x.r)}^n`, R`a_n = (C + D)\cdot ${p(x.r)}^n`, R`a_n = C\cdot ${p(x.r)}^n + D\cdot n`]
    : [R`a_n = C\cdot ${p(-x.r)}^n + D\cdot ${p(-x.s)}^n`, R`a_n = C\cdot ${p(x.r)}^n\cdot ${p(x.s)}^n`, R`a_n = C\cdot n^{${x.r}} + D\cdot n^{${x.s}}`, R`a_n = C\cdot ${p(x.r)}^{n} + D\cdot n\,${p(x.r)}^{n}`];
  return mc({
    prompt: `The characteristic equation of a recurrence is $${charTex(x.A, x.B)}$. What is the general solution?`,
    answer: $(ans), wrong: wrong.map($),
    explain: x.repeated
      ? `It factors as $(t ${plusTerm(-x.r, '')})^2$: a **repeated** root $${x.r}$. Then $a_n = C\\cdot ${p(x.r)}^n + D\\cdot n\\,${p(x.r)}^n$. The extra factor $n$ is what makes the second solution different.`
      : `Distinct roots $${x.r}$ and $${x.s}$, so $a_n = C\\cdot ${p(x.r)}^n + D\\cdot ${p(x.s)}^n$. The roots are the **bases**, not the exponents.`,
  });
}

function solveConstants() {
  const x = makeRec(false);
  const which = pick(['C', 'D']);
  const p = (b) => (b < 0 ? `(${b})` : `${b}`);
  return num({
    prompt: `$${recTex(x)}$ has roots $${x.r}$ and $${x.s}$, so $a_n = C\\cdot ${p(x.r)}^n + D\\cdot ${p(x.s)}^n$. Find $${which}$.`,
    answer: which === 'C' ? x.C : x.D,
    explain: `Use the initial values:\n$$\\begin{aligned} n=0:&\\quad C + D = ${x.a0}\\\\ n=1:&\\quad ${x.r}C ${plusTerm(x.s, 'D')} = ${x.a1}\\end{aligned}$$ Solving: $C = ${x.C}$, $D = ${x.D}$.`,
  });
}

function fullFormula() {
  const x = makeRec();
  const ans = formula(x);
  const wrong = x.repeated
    ? [formula(x, x.D, x.C), formula(x, x.C, -x.D), formula(x, x.C + 1, x.D)]
    : [formula(x, x.D, x.C), formula(x, -x.C, -x.D), formula(x, x.C, x.D, x.s, x.r), formula(x, x.C, -x.D)];
  return mc({
    prompt: `Solve: $$${recTex(x)}\\quad (k \\ge 2)$$`,
    answer: $(`a_n = ${ans}`),
    wrong: wrong.map((w) => $(`a_n = ${w}`)),
    explain: `Characteristic equation $${charTex(x.A, x.B)}$, roots $${x.r}${x.repeated ? ' (repeated)' : `, ${x.s}`}$. Fit the constants with $a_0 = ${x.a0}$ and $a_1 = ${x.a1}$ to get $C = ${x.C}$, $D = ${x.D}$.\n\n**Quick check for multiple choice:** plug in $n = 0$ and $n = 1$. Only the right formula gives ${x.a0} and ${x.a1}.`,
  });
}

function nextTerms() {
  const x = makeRec();
  const seq = [BigInt(x.a0), BigInt(x.a1)];
  while (seq.length < 5) seq.push(BigInt(x.A) * seq[seq.length - 1] + BigInt(x.B) * seq[seq.length - 2]);
  return list({
    prompt: `$${recTex(x)}$ for $k \\ge 2$. Find $a_2, a_3, a_4$.`,
    answer: seq.slice(2).map(String),
    explain: `$$\\begin{aligned}${[2, 3, 4].map((k) => R`a_{${k}} &= ${x.A}(${seq[k - 1]}) ${x.B < 0 ? '-' : '+'} ${Math.abs(x.B)}(${seq[k - 2]}) = ${seq[k]}`).join(R`\\`)}\\end{aligned}$$ (The formula $a_n = ${formula(x)}$ gives the same values.)`,
  });
}

function valueAt() {
  const x = makeRec();
  let n = int(6, 12);
  while (n > 4 && value(x, n) ** 2n >= 10n ** 12n) n--; // keep it short enough to type
  return num({
    prompt: `$${recTex(x)}$ for $k \\ge 2$. Find $a_{${n}}$. (Solve the recurrence first.)`,
    answer: value(x, n),
    explain: `$a_n = ${formula(x)}$, so $a_{${n}} = ${value(x, n)}$.`,
  });
}

function strongStep() {
  // The sheet's own example, or a fresh one.
  const x = chance(0.35) ? { r: 3, s: 2, C: 5, D: -3, A: 5, B: -6, a0: 2, a1: 9, repeated: false } : makeRec(false);
  const p = (b) => (b < 0 ? `(${b})` : `${b}`);
  const f = (e) => `${x.C}\\cdot ${p(x.r)}^{${e}} ${x.D < 0 ? '-' : '+'} ${Math.abs(x.D)}\\cdot ${p(x.s)}^{${e}}`;
  return mc({
    prompt: `Strong induction for $a_k = ${x.A}a_{k-1} ${plusTerm(x.B, 'a_{k-2}')}$ with claimed formula $a_n = ${f('n')}$. Substituting the hypothesis for $a_{k-1}$ and $a_{k-2}$, the coefficient of $${p(x.r)}^{k-2}$ is $${x.C}(${x.A}\\cdot ${p(x.r)} ${plusTerm(x.B, '')})$. Why does that equal $${x.C}\\cdot ${p(x.r)}^2$?`,
    answer: `Because $${x.r}$ is a root of $t^2 = ${x.A}t ${plusTerm(x.B, '')}$, so $${x.A}\\cdot ${p(x.r)} ${plusTerm(x.B, '')} = ${p(x.r)}^2$.`,
    wrong: [
      `Because $a_0 = ${x.a0}$ and $a_1 = ${x.a1}$.`,
      'By the inductive hypothesis applied to $a_{k+1}$.',
      `Because $${x.A} = ${x.r} + ${p(x.s)}$ is always a perfect square.`,
    ],
    explain: `Each root satisfies the characteristic equation: $${x.r}^2 = ${x.A}\\cdot ${p(x.r)} ${plusTerm(x.B, '')}$ (check: $${x.r * x.r} = ${x.A * x.r + x.B}$). So the $${p(x.r)}$-part becomes $${x.C}\\cdot ${p(x.r)}^{k-2}\\cdot ${p(x.r)}^2 = ${x.C}\\cdot ${p(x.r)}^{k}$. Same for the other root. That's the whole inductive step.`,
  });
}

const STRONG = [
  {
    q: 'Proving a formula for $a_k = 5a_{k-1} - 6a_{k-2}$ by strong induction. How many base cases do you check?',
    a: 'Two: $n = 0$ and $n = 1$.', w: ['One: $n = 0$.', 'Three: $n = 0, 1, 2$.', 'None; strong induction needs no base case.'],
    e: 'The step for $a_k$ uses the two previous terms, so the first two values must be checked directly.',
  },
  {
    q: 'In strong induction, the inductive hypothesis for proving $P(k)$ is:',
    a: '$P(i)$ is true for **all** integers $i$ with $0 \\le i < k$.', w: ['$P(k-1)$ is true.', '$P(k+1)$ is true.', '$P(i)$ is true for all integers $i$.'],
    e: 'You may use every earlier case, which is exactly what a recurrence going back two (or more) steps needs.',
  },
  {
    q: 'Why does ordinary induction (assume only $P(k-1)$) get stuck on $a_k = 5a_{k-1} - 6a_{k-2}$?',
    a: 'You also need the formula for $a_{k-2}$, which $P(k-1)$ alone doesn\'t give.', w: ['Because the formula involves exponents.', 'Because there are two roots.', 'It doesn\'t get stuck; ordinary induction works the same.'],
    e: 'The recurrence reaches back two terms, so the hypothesis must cover both $a_{k-1}$ and $a_{k-2}$.',
  },
];

function strongConcept() {
  const c = pick(STRONG);
  return mc({ prompt: c.q, answer: c.a, wrong: c.w, explain: c.e });
}

function orderSolve() {
  const x = makeRec(false);
  return order({
    prompt: `Order the steps to solve $${recTex(x)}$.`,
    steps: [
      `Write the characteristic equation $${charTex(x.A, x.B)}$.`,
      `Factor it to get roots $${x.r}$ and $${x.s}$.`,
      `Write the general solution $a_n = C\\cdot ${x.r < 0 ? `(${x.r})` : x.r}^n + D\\cdot ${x.s < 0 ? `(${x.s})` : x.s}^n$.`,
      `Use $a_0 = ${x.a0}$ and $a_1 = ${x.a1}$ to get $C = ${x.C}$, $D = ${x.D}$.`,
      'Prove the formula by strong induction (base cases $n = 0, 1$).',
    ],
    explain: 'Equation, roots, general form, constants from the initial values, then the proof.',
  });
}

export default {
  id: 'linear',
  title: 'Second-order recurrences',
  chapter: 5,
  sheet: [5],
  blurb: 'Characteristic equation, roots, constants from initial values, strong induction.',
  kinds: {
    charEq: { label: 'Characteristic equation', gen: charEq },
    roots: { label: 'Find the roots', gen: roots },
    generalForm: { label: 'General solution', gen: generalForm },
    solveConstants: { label: 'Fit the constants', gen: solveConstants },
    fullFormula: { label: 'Solve it', gen: fullFormula },
    nextTerms: { label: 'Compute terms', gen: nextTerms },
    valueAt: { label: 'Far term', gen: valueAt },
    strongStep: { label: 'Strong induction step', gen: strongStep },
    strongConcept: { label: 'Why strong induction', gen: strongConcept },
    orderSolve: { label: 'Order the method', gen: orderSolve },
  },
};
