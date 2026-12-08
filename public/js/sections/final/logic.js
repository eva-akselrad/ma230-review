// Final problem 1: truth tables and logical equivalence.
import { pick, chance, shuffle } from '../../core/rng.js';
import { mc, tf, text, $ } from '../../core/q.js';
import { V, NOT, AND, OR, IMP, IFF, ev, tex, rows, column, interesting, tableTex, varsOf } from '../../core/logic.js';

const p = V('p'), q = V('q'), r = V('r');

// Equivalences worth knowing by heart, as [left, right, name].
const KNOWN = [
  [IMP(p, q), OR(NOT(p), q), 'the conditional as a disjunction'],
  [IMP(p, q), IMP(NOT(q), NOT(p)), 'the contrapositive'],
  [NOT(IMP(p, q)), AND(p, NOT(q)), 'the negation of a conditional'],
  [NOT(AND(p, q)), OR(NOT(p), NOT(q)), "De Morgan's law"],
  [NOT(OR(p, q)), AND(NOT(p), NOT(q)), "De Morgan's law"],
  [IFF(p, q), AND(IMP(p, q), IMP(q, p)), 'the biconditional as two conditionals'],
  [AND(p, OR(q, r)), OR(AND(p, q), AND(p, r)), 'the distributive law'],
  [OR(p, AND(q, r)), AND(OR(p, q), OR(p, r)), 'the distributive law'],
  [OR(p, AND(p, q)), p, 'absorption'],
  [IMP(p, IMP(q, r)), IMP(AND(p, q), r), 'exportation'],
  [IMP(OR(p, q), r), AND(IMP(p, r), IMP(q, r)), 'proof by cases'],
];
// Look-alikes that are NOT equivalent.
const TRAPS = [
  [IMP(p, q), IMP(q, p), 'the converse is not equivalent'],
  [IMP(p, q), IMP(NOT(p), NOT(q)), 'the inverse is not equivalent'],
  [NOT(IMP(p, q)), IMP(NOT(p), NOT(q)), 'the negation of p → q is p ∧ ¬q, not the inverse'],
  [NOT(AND(p, q)), AND(NOT(p), NOT(q)), 'De Morgan flips ∧ to ∨'],
  [NOT(OR(p, q)), OR(NOT(p), NOT(q)), 'De Morgan flips ∨ to ∧'],
  [IMP(p, OR(q, r)), OR(IMP(p, q), AND(p, r)), 'they differ on one row'],
  [IMP(AND(p, q), r), AND(IMP(p, r), IMP(q, r)), 'only one of p, q needs to lead to r'],
];

const names = (...fs) => ['p', 'q', 'r'].filter((x) => fs.some((f) => varsOf(f).has(x)));

function sameTable(a, b) {
  const ns = names(a, b);
  return column(a, ns) === column(b, ns);
}

function verifyByTable() {
  const [a, b, why] = pick(chance(0.6) ? KNOWN : TRAPS);
  const ns = names(a, b);
  const same = sameTable(a, b);
  const bad = rows(ns).find((env) => ev(a, env) !== ev(b, env));
  return tf({
    prompt: `Use a truth table: is $${tex(a)} \\equiv ${tex(b)}$?`,
    truth: same,
    labels: ['Equivalent', 'Not equivalent'],
    explain: `$$${tableTex(ns, [{ head: tex(a), f: a }, { head: tex(b), f: b }])}$$ ${same ? `The two columns match on every row, so they are equivalent (${why}).` : `They differ when ${ns.map((x) => `$${x} = ${bad[x] ? 1 : 0}$`).join(', ')}: ${why}.`}`,
  });
}

function fillColumn() {
  const ns = chance(0.5) ? ['p', 'q'] : ['p', 'q', 'r'];
  const f = interesting(ns, ns.length === 2 ? 2 : 2);
  const col = column(f, ns);
  return text({
    prompt: `Fill in the truth-table column for $${tex(f)}$. Type it top to bottom as 1s and 0s, rows in this order: $$${tableTex(ns, [{ head: tex(f), blank: true }])}$$`,
    answer: col, placeholder: `${ns.length === 2 ? 4 : 8} bits, like ${ns.length === 2 ? '1011' : '10110100'}`,
    answerText: `\`${col}\``,
    explain: `$$${tableTex(ns, [{ head: tex(f), f }])}$$ Work from the inside out. Remember $a \\to b$ is false only when $a = 1$ and $b = 0$.`,
  });
}

function pickEquivalent() {
  const [a, b] = pick(KNOWN);
  const wrong = shuffle(TRAPS.filter(([x]) => sameTable(x, a)).map(([, y]) => y))
    .concat(shuffle(KNOWN.map(([x]) => x).concat(KNOWN.map(([, y]) => y))).filter((x) => !sameTable(x, a) && names(x).every((n) => names(a, b).includes(n))));
  return mc({
    prompt: `Which of these is logically equivalent to $${tex(a)}$?`,
    answer: $(tex(b)),
    wrong: wrong.map((w) => $(tex(w))),
    explain: `$${tex(a)} \\equiv ${tex(b)}$: their truth tables agree on every row. The others differ on at least one row.`,
  });
}

function negate() {
  const items = [
    [IMP(p, q), AND(p, NOT(q)), [IMP(NOT(p), NOT(q)), IMP(q, p), AND(NOT(p), q), OR(NOT(p), NOT(q))]],
    [AND(p, q), OR(NOT(p), NOT(q)), [AND(NOT(p), NOT(q)), OR(p, NOT(q)), IMP(p, q)]],
    [OR(p, q), AND(NOT(p), NOT(q)), [OR(NOT(p), NOT(q)), AND(p, NOT(q)), IMP(NOT(p), q)]],
    [IMP(p, OR(q, r)), AND(p, AND(NOT(q), NOT(r))), [AND(p, OR(NOT(q), NOT(r))), IMP(NOT(p), AND(NOT(q), NOT(r))), OR(NOT(p), AND(q, r))]],
    [AND(p, IMP(q, r)), OR(NOT(p), AND(q, NOT(r))), [AND(NOT(p), AND(q, NOT(r))), OR(NOT(p), IMP(q, NOT(r))), AND(NOT(p), IMP(NOT(q), NOT(r)))]],
    [IFF(p, q), OR(AND(p, NOT(q)), AND(NOT(p), q)), [IFF(NOT(p), NOT(q)), AND(NOT(p), NOT(q)), OR(AND(p, q), AND(NOT(p), NOT(q)))]],
  ];
  const [f, ans, wrong] = pick(items);
  return mc({
    prompt: `Which is equivalent to $\\neg(${tex(f)})$?`,
    answer: $(tex(ans)),
    wrong: wrong.filter((w) => !sameTable(w, ans)).map((w) => $(tex(w))),
    explain: `Push the $\\neg$ inside: $\\neg(a \\to b) \\equiv a \\wedge \\neg b$, $\\neg(a \\wedge b) \\equiv \\neg a \\vee \\neg b$, $\\neg(a \\vee b) \\equiv \\neg a \\wedge \\neg b$. So $\\neg(${tex(f)}) \\equiv ${tex(ans)}$.`,
  });
}

function classify() {
  const ns = ['p', 'q'];
  const pool = [
    [OR(p, NOT(p)), 'Tautology'], [AND(p, NOT(p)), 'Contradiction'], [IMP(AND(p, q), p), 'Tautology'],
    [IMP(p, OR(p, q)), 'Tautology'], [AND(AND(p, q), NOT(q)), 'Contradiction'], [IFF(IMP(p, q), OR(NOT(p), q)), 'Tautology'],
    [IMP(AND(p, IMP(p, q)), q), 'Tautology'], [AND(IMP(p, q), AND(p, NOT(q))), 'Contradiction'],
  ];
  let f, kind;
  if (chance(0.55)) [f, kind] = pick(pool);
  else {
    f = interesting(ns, 2);
    const col = column(f, ns);
    kind = /0/.test(col) ? (/1/.test(col) ? 'Contingency' : 'Contradiction') : 'Tautology';
  }
  const used = names(f);
  return mc({
    prompt: `Is $${tex(f)}$ a tautology, a contradiction, or neither (a contingency)?`,
    answer: kind, wrong: ['Tautology', 'Contradiction', 'Contingency'], keepOrder: true,
    explain: `$$${tableTex(used, [{ head: tex(f), f }])}$$ Tautology: every row true. Contradiction: every row false. Otherwise it's a contingency.`,
  });
}

function evaluateRow() {
  const ns = ['p', 'q', 'r'];
  const f = interesting(ns, 3);
  const env = { p: chance(0.5), q: chance(0.5), r: chance(0.5) };
  const v = ev(f, env);
  return tf({
    prompt: `If $p$ is ${env.p ? 'true' : 'false'}, $q$ is ${env.q ? 'true' : 'false'} and $r$ is ${env.r ? 'true' : 'false'}, what is the truth value of $$${tex(f)}?$$`,
    truth: v,
    explain: `Substitute $p = ${env.p ? 1 : 0}$, $q = ${env.q ? 1 : 0}$, $r = ${env.r ? 1 : 0}$ and evaluate the innermost parts first. The result is ${v ? 'true' : 'false'}.`,
  });
}

function conditionalFacts() {
  const c = pick([
    { q: 'When is $p \\to q$ false?', a: 'Only when $p$ is true and $q$ is false.', w: ['Only when $p$ is false and $q$ is true.', 'Whenever $p$ is false.', 'Whenever $p$ and $q$ differ.'], e: 'A promise is broken only if the condition happens and the result doesn\'t. A false hypothesis makes the conditional vacuously true.' },
    { q: 'The **contrapositive** of $p \\to q$ is:', a: '$\\neg q \\to \\neg p$', w: ['$q \\to p$', '$\\neg p \\to \\neg q$', '$\\neg q \\to p$'], e: 'Contrapositive: swap and negate both. It is equivalent to the original. The converse ($q \\to p$) and the inverse ($\\neg p \\to \\neg q$) are not.' },
    { q: 'The **converse** of "If it rains, the game is cancelled" is:', a: '"If the game is cancelled, it rains."', w: ['"If it doesn\'t rain, the game isn\'t cancelled."', '"If the game isn\'t cancelled, it doesn\'t rain."', '"It rains and the game isn\'t cancelled."'], e: 'Converse swaps hypothesis and conclusion. The second choice is the inverse, the third the contrapositive, the last the negation.' },
    { q: '"$p$ only if $q$" means:', a: '$p \\to q$', w: ['$q \\to p$', '$p \\leftrightarrow q$', '$\\neg p \\to \\neg q$'], e: '"Only if" introduces the conclusion: $p$ can only happen if $q$ does, so $p \\to q$.' },
    { q: '"$p$ is a sufficient condition for $q$" means:', a: '$p \\to q$', w: ['$q \\to p$', '$\\neg q \\to p$', '$p \\wedge q$'], e: 'Sufficient: $p$ is enough to guarantee $q$. Necessary is the other way: "$p$ is necessary for $q$" is $q \\to p$.' },
    { q: '"$p$ is a necessary condition for $q$" means:', a: '$q \\to p$', w: ['$p \\to q$', '$p \\leftrightarrow q$', '$\\neg p \\wedge q$'], e: 'Necessary: you can\'t have $q$ without $p$, so $q \\to p$.' },
    { q: 'How many rows does a truth table with 4 variables have?', a: '$16$', w: ['$8$', '$4$', '$32$'], e: 'Each variable doubles the rows: $2^4 = 16$.' },
  ]);
  return mc({ prompt: c.q, answer: c.a, wrong: c.w, explain: c.e });
}

export default {
  id: 'logic',
  title: 'Truth tables',
  group: 'Logic',
  sheet: [1],
  blurb: 'Truth tables, logical equivalence (p → q ≡ ¬p ∨ q), negations, tautologies.',
  kinds: {
    verifyByTable: { label: 'Equivalent or not?', gen: verifyByTable },
    fillColumn: { label: 'Fill the truth table', gen: fillColumn },
    pickEquivalent: { label: 'Find the equivalent', gen: pickEquivalent },
    negate: { label: 'Negate it', gen: negate },
    classify: { label: 'Tautology or contradiction', gen: classify },
    evaluateRow: { label: 'Evaluate one row', gen: evaluateRow },
    conditionalFacts: { label: 'Conditionals', gen: conditionalFacts },
  },
};
