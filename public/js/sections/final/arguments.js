// Final problem 4: is the argument valid? Forms, fallacies, and truth-table checks.
import { pick, chance, shuffle } from '../../core/rng.js';
import { mc, tf, $ } from '../../core/q.js';
import { V, NOT, AND, OR, IMP, ev, tex, rows, varsOf, randomFormula } from '../../core/logic.js';

const PEOPLE = ['Keisha', 'Tarik', 'Ming', 'Rosa', 'Dev', 'Amara', 'Jonah', 'Lena'];
const PAIRS = [
  ['is healthy', 'eats an apple a day', 'H', 'A'],
  ['studies discrete mathematics', 'is good at logic', 'D', 'L'],
  ['is a test subject', 'has signed the waiver', 'S', 'W'],
  ['owns a portal device', 'has passed the safety course', 'P', 'C'],
  ['is a mathematician', 'drinks coffee', 'M', 'K'],
  ['lives in the dorms', 'has a meal plan', 'R', 'F'],
  ['is a square', 'is a rectangle', 'S', 'R'],
];
const NEG = (v) => v.replace(/^is /, 'is not ').replace(/^(eats|studies|owns|has|drinks|lives)/, (m) => `does not ${{ eats: 'eat', studies: 'study', owns: 'own', has: 'have', drinks: 'drink', lives: 'live' }[m]}`);

// form: [premise 2 kind, conclusion kind, valid, name]
const FORMS = [
  { key: 'mp', p2: 'P', c: 'Q', valid: true, name: 'Universal modus ponens' },
  { key: 'mt', p2: '¬Q', c: '¬P', valid: true, name: 'Universal modus tollens' },
  { key: 'ce', p2: 'Q', c: 'P', valid: false, name: 'Converse error' },
  { key: 'ie', p2: '¬P', c: '¬Q', valid: false, name: 'Inverse error' },
];

function wordArgument() {
  const [p, q, P, Q] = pick(PAIRS);
  const who = pick(PEOPLE);
  const form = pick(FORMS);
  const say = { P: `${who} ${p}.`, Q: `${who} ${q}.`, '¬P': `${who} ${NEG(p)}.`, '¬Q': `${who} ${NEG(q)}.` };
  const sym = { P: `${P}(\\text{${who}})`, Q: `${Q}(\\text{${who}})`, '¬P': `\\neg ${P}(\\text{${who}})`, '¬Q': `\\neg ${Q}(\\text{${who}})` };
  return tf({
    prompt: `Is this argument valid?\n\n- Everyone who ${p} ${q.replace(/^is /, 'is ')}.\n- ${say[form.p2]}\n- Therefore, ${say[form.c]}`,
    truth: form.valid,
    labels: ['Valid', 'Not valid'],
    explain: `Formally: $\\forall x\\,(${P}(x) \\to ${Q}(x))$, $${sym[form.p2]}$, $\\therefore ${sym[form.c]}$. This is **${form.name.toLowerCase()}**, which is ${form.valid ? 'valid' : `not valid: the premises allow a person who ${NEG(p)} but still ${q}, and in that case the premises are true while the conclusion is false`}.`,
  });
}

function nameForm() {
  const forms = [
    { prem: ['p \\to q', 'p'], c: 'q', name: 'Modus ponens' },
    { prem: ['p \\to q', '\\neg q'], c: '\\neg p', name: 'Modus tollens' },
    { prem: ['p \\to q', 'q'], c: 'p', name: 'Converse error' },
    { prem: ['p \\to q', '\\neg p'], c: '\\neg q', name: 'Inverse error' },
    { prem: ['p \\vee q', '\\neg p'], c: 'q', name: 'Disjunctive syllogism' },
    { prem: ['p \\to q', 'q \\to r'], c: 'p \\to r', name: 'Transitivity (hypothetical syllogism)' },
    { prem: ['p \\vee q', 'p \\to r', 'q \\to r'], c: 'r', name: 'Proof by division into cases' },
    { prem: ['\\neg p \\to \\mathbf{c}'], c: 'p', name: 'Contradiction rule' },
  ];
  const f = pick(forms);
  return mc({
    prompt: `Name this argument form: $$${f.prem.join(',\\quad ')}\\quad \\therefore\\ ${f.c}$$`,
    answer: f.name, wrong: shuffle(forms.filter((x) => x !== f).map((x) => x.name)),
    explain: `${f.name}.${/error/i.test(f.name) ? ' It is a fallacy: there is a row where the premises are true and the conclusion is false.' : ' It is valid.'}`,
  });
}

/** Valid iff no row makes every premise true and the conclusion false. */
function truthTableValidity() {
  const ns = ['p', 'q', 'r'];
  let prem, concl;
  for (let i = 0; i < 100; i++) {
    prem = [randomFormula(ns, 1), randomFormula(ns, 1)];
    concl = randomFormula(ns, 1);
    const used = new Set([...varsOf(prem[0]), ...varsOf(prem[1]), ...varsOf(concl)]);
    const constant = [...prem, concl].some((f) => { const c = rows(ns).map((e) => ev(f, e)); return c.every(Boolean) || !c.some(Boolean); });
    if (!constant && used.size >= 2 && rows(ns).some((e) => prem.every((f) => ev(f, e)))) break;
  }
  const used = ns.filter((x) => [...prem, concl].some((f) => varsOf(f).has(x)));
  const bad = rows(used).find((e) => prem.every((f) => ev(f, e)) && !ev(concl, e));
  return tf({
    prompt: `Use a truth table: is this argument valid? $$${prem.map((f) => tex(f)).join(',\\quad ')}\\quad \\therefore\\ ${tex(concl)}$$`,
    truth: !bad, labels: ['Valid', 'Not valid'],
    explain: bad
      ? `Not valid. On the row ${used.map((x) => `$${x} = ${bad[x] ? 1 : 0}$`).join(', ')} both premises are true but the conclusion is false.`
      : 'Valid. On every row where all premises are true (the critical rows), the conclusion is also true.',
  });
}

function sheetArguments() {
  const items = [
    { s: 'All healthy people eat an apple a day. Keisha eats an apple a day. So, Keisha is a healthy person.', v: false, e: 'Converse error: $\\forall x(H(x) \\to A(x))$ and $A(\\text{Keisha})$ do not give $H(\\text{Keisha})$.' },
    { s: 'If a product of two numbers is 0, then at least one of the numbers is 0. For a particular $x$, neither $2x + 1$ nor $x - 7$ is 0. So $(2x + 1)(x - 7) \\ne 0$.', v: true, e: 'Universal modus tollens: $xy = 0 \\to (x = 0 \\vee y = 0)$; the conclusion part is false, so the hypothesis is false.' },
    { s: 'For all students $x$, if $x$ studies discrete mathematics, then $x$ is good at logic. Tarik studies discrete mathematics. So Tarik is good at logic.', v: true, e: 'Universal modus ponens.' },
    { s: 'If it is raining, the ground is wet. The ground is not wet. So it is not raining.', v: true, e: 'Modus tollens.' },
    { s: 'If you study, you pass. You did not study. So you did not pass.', v: false, e: 'Inverse error: you might pass anyway.' },
  ];
  const it = pick(items);
  return tf({ prompt: `Valid or not? ${it.s}`, truth: it.v, labels: ['Valid', 'Not valid'], explain: it.e });
}

export default {
  id: 'arguments',
  title: 'Valid arguments',
  group: 'Logic',
  sheet: [4],
  blurb: 'Modus ponens and tollens versus the converse and inverse errors.',
  kinds: {
    wordArgument: { label: 'Valid or not?', gen: wordArgument },
    sheetArguments: { label: 'Arguments from the sheet', gen: sheetArguments },
    nameForm: { label: 'Name the form', gen: nameForm },
    truthTableValidity: { label: 'Check with a truth table', gen: truthTableValidity },
  },
};
