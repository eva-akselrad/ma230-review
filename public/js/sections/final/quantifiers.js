// Final problem 3: formalize with quantifiers, and negate.
import { int, pick, chance, shuffle } from '../../core/rng.js';
import { mc, tf, $ } from '../../core/q.js';

/* Quantified formulas: { q: 'all' | 'ex', v, dom, body } | { op, a, b } | { atom: 'T(x,y)' } */
const ALL = (v, body, dom) => ({ q: 'all', v, dom, body });
const EX = (v, body, dom) => ({ q: 'ex', v, dom, body });
const A = (s) => ({ atom: s });
const N = (a) => ({ op: 'not', a });
const AN = (a, b) => ({ op: 'and', a, b });
const OR_ = (a, b) => ({ op: 'or', a, b });
const IM = (a, b) => ({ op: 'imp', a, b });

/** Push a negation all the way in. */
function neg(f) {
  if (f.q) return { q: f.q === 'all' ? 'ex' : 'all', v: f.v, dom: f.dom, body: neg(f.body) };
  if (f.atom) return N(f);
  switch (f.op) {
    case 'not': return f.a;
    case 'and': return OR_(neg(f.a), neg(f.b));
    case 'or': return AN(neg(f.a), neg(f.b));
    case 'imp': return AN(f.a, neg(f.b));
    default: throw new Error(f.op);
  }
}
function tex(f, top = true) {
  if (f.q) return `${f.q === 'all' ? '\\forall' : '\\exists'} ${f.v}${f.dom ? ` \\in ${f.dom}` : ''}\\,${f.body.q ? ' ' : ''}${f.body.q ? tex(f.body) : `(${tex(f.body)})`}`;
  if (f.atom) return f.atom;
  if (f.op === 'not') return f.a.atom ? `\\neg ${f.a.atom}` : `\\neg(${tex(f.a)})`;
  const sym = { and: '\\wedge', or: '\\vee', imp: '\\to' }[f.op];
  const s = `${tex(f.a, false)} ${sym} ${tex(f.b, false)}`;
  return top ? s : `(${s})`;
}

// Wrong negations students write: flip only the quantifiers, or only the inside, or negate the wrong part.
function flipQuantsOnly(f) {
  if (f.q) return { ...f, q: f.q === 'all' ? 'ex' : 'all', body: flipQuantsOnly(f.body) };
  return f;
}
function negInsideOnly(f) {
  if (f.q) return { ...f, body: negInsideOnly(f.body) };
  return neg(f);
}
function imp2or(f) { // ¬(a → b) mistaken as ¬a → ¬b
  if (f.q) return { ...f, q: f.q === 'all' ? 'ex' : 'all', body: imp2or(f.body) };
  if (f.op === 'imp') return IM(neg(f.a), neg(f.b));
  return neg(f);
}

const SHAPES = [
  () => ALL('x', EX('y', A('P(x, y)'))),
  () => EX('x', ALL('y', A('P(x, y)'))),
  () => ALL('x', IM(A('P(x)'), A('Q(x)'))),
  () => EX('x', AN(A('P(x)'), N(A('Q(x)')))),
  () => ALL('x', IM(A('P(x)'), EX('y', AN(A('Q(y)'), A('R(x, y)'))))),
  () => ALL('x', OR_(A('P(x)'), A('Q(x)'))),
  () => EX('x', ALL('y', IM(A('P(y)'), A('R(x, y)')))),
  () => ALL('x', ALL('y', IM(A('P(x, y)'), A('P(y, x)')))),
  () => ALL('x', EX('y', AN(A('P(y)'), A('x < y'))), '\\mathbb{R}'),
];

function negateSymbolic() {
  const f = pick(SHAPES)();
  const ans = neg(f);
  return mc({
    prompt: `Which is the negation of $$${tex(f)}?$$`,
    answer: $(tex(ans)),
    wrong: [flipQuantsOnly(f), negInsideOnly(f), imp2or(f)].map((w) => $(tex(w))),
    explain: `Move the $\\neg$ left to right: each $\\forall$ becomes $\\exists$ and each $\\exists$ becomes $\\forall$, then negate the inside. Remember $\\neg(a \\to b) \\equiv a \\wedge \\neg b$, $\\neg(a \\wedge b) \\equiv \\neg a \\vee \\neg b$.\n$$\\neg\\big(${tex(f)}\\big) \\equiv ${tex(ans)}$$`,
  });
}

// English statements with formal versions and negations (from the sheet and in its style).
const ENGLISH = [
  { s: 'Everybody trusts somebody.', f: '\\forall x\\,\\exists y\\,T(x, y)', n: 'Somebody trusts nobody.', nf: '\\exists x\\,\\forall y\\,\\neg T(x, y)', wf: ['\\exists x\\,\\forall y\\,T(x, y)', '\\forall y\\,\\exists x\\,T(x, y)', '\\exists y\\,\\forall x\\,T(x, y)'], wn: ['Nobody trusts anybody.', 'Everybody distrusts somebody.', 'Somebody trusts everybody.'] },
  { s: 'Somebody trusts everybody.', f: '\\exists x\\,\\forall y\\,T(x, y)', n: 'Everybody distrusts somebody.', nf: '\\forall x\\,\\exists y\\,\\neg T(x, y)', wf: ['\\forall x\\,\\exists y\\,T(x, y)', '\\forall y\\,\\exists x\\,T(x, y)', '\\exists x\\,\\exists y\\,T(x, y)'], wn: ['Nobody trusts anybody.', 'Somebody trusts nobody.', 'Everybody trusts somebody.'] },
  { s: 'Everybody is trusted by somebody.', f: '\\forall y\\,\\exists x\\,T(x, y)', n: 'Somebody is trusted by nobody.', nf: '\\exists y\\,\\forall x\\,\\neg T(x, y)', wf: ['\\forall x\\,\\exists y\\,T(x, y)', '\\exists x\\,\\forall y\\,T(x, y)', '\\exists y\\,\\forall x\\,T(x, y)'], wn: ['Nobody is trusted by anybody.', 'Somebody trusts nobody.', 'Everybody is trusted by everybody.'] },
  { s: 'Any even integer equals the sum of two odd integers.', f: '\\forall x\\,\\big(E(x) \\to \\exists y\\,\\exists z\\,(O(y) \\wedge O(z) \\wedge x = y + z)\\big)', n: 'Some even integer is not the sum of any two odd integers.', nf: '\\exists x\\,\\big(E(x) \\wedge \\forall y\\,\\forall z\\,\\neg(O(y) \\wedge O(z) \\wedge x = y + z)\\big)', wf: ['\\exists x\\,\\big(E(x) \\wedge \\exists y\\,\\exists z\\,(O(y) \\wedge O(z) \\wedge x = y + z)\\big)', '\\forall x\\,\\forall y\\,\\forall z\\,\\big(E(x) \\to x = y + z\\big)', '\\exists y\\,\\exists z\\,\\forall x\\,\\big(E(x) \\to x = y + z\\big)'], wn: ['No even integer is the sum of two odd integers.', 'Every even integer is the sum of two even integers.', 'Some odd integer is the sum of two even integers.'] },
  { s: 'There is no smallest positive real number.', f: '\\neg\\exists x \\in \\mathbb{R}^+\\,\\forall y \\in \\mathbb{R}^+\\,(x \\le y)', n: 'There is a smallest positive real number.', nf: '\\exists x \\in \\mathbb{R}^+\\,\\forall y \\in \\mathbb{R}^+\\,(x \\le y)', wf: ['\\exists x \\in \\mathbb{R}^+\\,\\forall y \\in \\mathbb{R}^+\\,(x \\le y)', '\\forall x \\in \\mathbb{R}^+\\,\\exists y \\in \\mathbb{R}^+\\,(x \\le y)', '\\neg\\forall x \\in \\mathbb{R}^+\\,\\exists y \\in \\mathbb{R}^+\\,(y < x)'], wn: ['Every positive real number is the smallest.', 'There is no largest positive real number.', 'Some positive real number is not smaller than itself.'] },
  { s: 'Every student has taken some math class.', f: '\\forall s\\,\\exists c\\,\\big(M(c) \\wedge T(s, c)\\big)', n: 'Some student has taken no math class.', nf: '\\exists s\\,\\forall c\\,\\big(M(c) \\to \\neg T(s, c)\\big)', wf: ['\\exists c\\,\\forall s\\,\\big(M(c) \\wedge T(s, c)\\big)', '\\forall s\\,\\forall c\\,\\big(M(c) \\to T(s, c)\\big)', '\\forall s\\,\\exists c\\,\\big(M(c) \\to T(s, c)\\big)'], wn: ['No student has taken any math class.', 'Every student has skipped some math class.', 'Some student has taken every math class.'] },
  { s: 'All dogs are friendly.', f: '\\forall x\\,\\big(D(x) \\to F(x)\\big)', n: 'Some dog is not friendly.', nf: '\\exists x\\,\\big(D(x) \\wedge \\neg F(x)\\big)', wf: ['\\forall x\\,\\big(D(x) \\wedge F(x)\\big)', '\\exists x\\,\\big(D(x) \\wedge F(x)\\big)', '\\forall x\\,\\big(F(x) \\to D(x)\\big)'], wn: ['No dogs are friendly.', 'All dogs are unfriendly.', 'Some friendly thing is not a dog.'] },
  { s: 'Some integer is both prime and even.', f: '\\exists n \\in \\mathbb{Z}\\,\\big(P(n) \\wedge E(n)\\big)', n: 'No integer is both prime and even.', nf: '\\forall n \\in \\mathbb{Z}\\,\\big(\\neg P(n) \\vee \\neg E(n)\\big)', wf: ['\\exists n \\in \\mathbb{Z}\\,\\big(P(n) \\to E(n)\\big)', '\\forall n \\in \\mathbb{Z}\\,\\big(P(n) \\wedge E(n)\\big)', '\\exists n \\in \\mathbb{Z}\\,P(n) \\vee E(n)'], wn: ['Some integer is neither prime nor even.', 'Every integer is prime and odd.', 'Some integer is prime and odd.'] },
];

function formalize() {
  const e = pick(ENGLISH);
  return mc({
    prompt: `Write formally with quantifiers: "${e.s}"`,
    answer: $(e.f), wrong: e.wf.map($),
    explain: `$${e.f}$. Read it back aloud to check: the order of the quantifiers matters. "$\\forall x\\,\\exists y$" lets $y$ depend on $x$; "$\\exists y\\,\\forall x$" asks for one $y$ that works for every $x$.${e.s.startsWith('There is no smallest') ? ' (The sheet writes this one with $\\mathbb{N}^+$; for positive integers the statement would be false, since 1 is smallest.)' : ''}`,
  });
}

function negateEnglish() {
  const e = pick(ENGLISH);
  return mc({
    prompt: `What is the negation of "${e.s}"`,
    answer: e.n, wrong: e.wn,
    explain: `Formally: $\\neg\\big(${e.f}\\big) \\equiv ${e.nf}$. In words: "${e.n}" The negation must be true exactly when the original is false, not merely "the opposite-sounding" sentence.`,
  });
}

// Evaluate a quantified statement over a small domain, by brute force.
const PREDS = [
  { t: 'x < y', f: (x, y) => x < y }, { t: 'x \\le y', f: (x, y) => x <= y }, { t: 'x + y = 0', f: (x, y) => x + y === 0 },
  { t: 'x \\cdot y = x', f: (x, y) => x * y === x }, { t: 'x \\ne y', f: (x, y) => x !== y }, { t: 'x + y \\text{ is even}', f: (x, y) => (x + y) % 2 === 0 },
  { t: 'y = x^2', f: (x, y) => y === x * x }, { t: 'x \\mid y', f: (x, y) => x !== 0 && y % x === 0 }, { t: 'x > y', f: (x, y) => x > y },
];
function evaluateDomain() {
  const D = pick([[1, 2, 3, 4], [-1, 0, 1], [0, 1, 2, 3], [-2, -1, 1, 2], [1, 2, 4]]);
  const p = pick(PREDS);
  const shape = pick(['AE', 'EA', 'AA', 'EE']);
  const every = (fn) => D.every(fn), some = (fn) => D.some(fn);
  const Q = { A: every, E: some };
  const truth = Q[shape[0]]((x) => Q[shape[1]]((y) => p.f(x, y)));
  const sym = (c) => (c === 'A' ? '\\forall' : '\\exists');
  let why;
  if (shape === 'AE') { const bad = D.find((x) => !D.some((y) => p.f(x, y))); why = truth ? `Every $x$ has a partner: ${D.map((x) => `$x = ${x}$: $y = ${D.find((y) => p.f(x, y))}$`).join(', ')}.` : `$x = ${bad}$ has no $y$ that works.`; }
  else if (shape === 'EA') { const good = D.find((x) => D.every((y) => p.f(x, y))); why = truth ? `$x = ${good}$ works for every $y$.` : `No single $x$ works for every $y$ in the domain.`; }
  else if (shape === 'AA') { const bad = D.flatMap((x) => D.map((y) => [x, y])).find(([x, y]) => !p.f(x, y)); why = truth ? 'It holds for every pair.' : `It fails for $x = ${bad[0]}$, $y = ${bad[1]}$.`; }
  else { const good = D.flatMap((x) => D.map((y) => [x, y])).find(([x, y]) => p.f(x, y)); why = truth ? `$x = ${good[0]}$, $y = ${good[1]}$ works.` : 'No pair works.'; }
  return tf({
    prompt: `Domain $D = \\{${D.join(', ')}\\}$ for both $x$ and $y$. True or false: $$${sym(shape[0])} x\\, ${sym(shape[1])} y\\,(${p.t})$$`,
    truth, explain: why,
  });
}

function quantOrder() {
  const c = pick([
    { q: 'Over the integers, which is true?', a: '$\\forall x\\,\\exists y\\,(y > x)$', w: ['$\\exists y\\,\\forall x\\,(y > x)$', '$\\forall x\\,\\forall y\\,(y > x)$', '$\\exists x\\,\\forall y\\,(y > x)$'], e: 'Every integer has a bigger one ($y = x + 1$), but no single integer is bigger than all of them.' },
    { q: 'To prove "$\\forall x\\,P(x)$" is **false**, you need:', a: 'One $x$ where $P(x)$ is false (a counterexample).', w: ['To show $P(x)$ is false for every $x$.', 'One $x$ where $P(x)$ is true.', 'A proof that $\\exists x\\,P(x)$.'], e: '$\\neg\\forall x\\,P(x) \\equiv \\exists x\\,\\neg P(x)$: a single counterexample.' },
    { q: 'To prove "$\\exists x\\,P(x)$" is **true**, you need:', a: 'One $x$ where $P(x)$ is true.', w: ['To check every $x$.', 'A counterexample.', 'To show $\\forall x\\,P(x)$ is false.'], e: 'An existential statement is proved by exhibiting a witness.' },
    { q: '$\\neg\\forall x\\,\\exists y\\,P(x, y)$ is equivalent to:', a: '$\\exists x\\,\\forall y\\,\\neg P(x, y)$', w: ['$\\forall x\\,\\exists y\\,\\neg P(x, y)$', '$\\exists x\\,\\exists y\\,\\neg P(x, y)$', '$\\neg\\exists x\\,\\forall y\\,P(x, y)$'], e: 'Flip each quantifier as the $\\neg$ moves past it, then negate the predicate.' },
  ]);
  return mc({ prompt: c.q, answer: c.a, wrong: c.w, explain: c.e });
}

export default {
  id: 'quantifiers',
  title: 'Quantifiers & negation',
  group: 'Logic',
  sheet: [3],
  blurb: 'Translate English to ∀/∃, negate statements, and evaluate them on small domains.',
  kinds: {
    formalize: { label: 'English → symbols', gen: formalize },
    negateEnglish: { label: 'Negate in English', gen: negateEnglish },
    negateSymbolic: { label: 'Negate in symbols', gen: negateSymbolic },
    evaluateDomain: { label: 'True on this domain?', gen: evaluateDomain },
    quantOrder: { label: 'Order and proof', gen: quantOrder },
  },
};
