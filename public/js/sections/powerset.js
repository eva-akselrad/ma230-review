// Sheet problem 8: power sets, P(P(A)), ∈ versus ⊆.
import { int, pick, chance, sample, shuffle } from '../core/rng.js';
import { mc, num, tf, $ } from '../core/q.js';

// Finite sets as canonical sorted arrays; atoms are strings.
const S = (...xs) => canon(xs);
function canon(xs) {
  const seen = new Map();
  for (const x of xs) seen.set(key(x), x);
  return [...seen.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)).map((e) => e[1]);
}
const isSet = (x) => Array.isArray(x);
function key(x) { return isSet(x) ? `{${x.map(key).join(',')}}` : `${x}`; }
function texOf(x) {
  if (!isSet(x)) return x;
  if (!x.length) return '\\varnothing';
  // sort for display: atoms first, then by size
  const items = [...x].sort((a, b) => (isSet(a) ? 1 : 0) - (isSet(b) ? 1 : 0) || (isSet(a) && isSet(b) ? a.length - b.length : 0) || (key(a) < key(b) ? -1 : 1));
  return `\\{${items.map(texOf).join(', ')}\\}`;
}
function power(A) {
  let out = [[]];
  for (const x of A) out = out.concat(out.map((s) => [...s, x]));
  return canon(out.map((s) => canon(s)));
}
const member = (x, A) => A.some((y) => key(y) === key(x));
const subset = (X, A) => isSet(X) && X.every((x) => member(x, A));

function sizes() {
  const n = int(0, 5);
  const depth = pick([1, 1, 2, 2, 3]);
  if (depth === 3 && n > 2) return sizes();
  let size = BigInt(n);
  for (let i = 0; i < depth; i++) size = 2n ** size;
  const P = (inner, d) => (d === 0 ? inner : `\\mathcal{P}(${P(inner, d - 1)})`);
  const A = n === 0 ? '\\varnothing' : `\\{${['a', 'b', 'c', 'd', 'e'].slice(0, n).join(', ')}\\}`;
  const steps = []; let s = n;
  for (let i = 0; i < depth; i++) { steps.push(`2^{${s}} = ${2 ** s}`); s = 2 ** s; }
  let prev = BigInt(n); for (let i = 0; i < depth - 1; i++) prev = 2n ** prev;
  const pw = (e) => (e >= 0n && e <= 64n ? 2n ** e : 0n);
  return num({
    prompt: `Let $A = ${A}$. How many elements does $${P('A', depth)}$ have?`,
    answer: size,
    answerText: `$2^{${prev}}$`,
    wrong: [[`2^{${prev + 1n}}`, pw(prev + 1n)], [`2^{${prev * 2n}}`, pw(prev * 2n)], [`${prev}^2`, prev * prev], [`2^{${prev - 1n}}`, pw(prev - 1n)], [`${2n * prev}`, 2n * prev]],
    explain: `$|\\mathcal{P}(X)| = 2^{|X|}$. Start with $|A| = ${n}$ and apply it ${depth} time${depth > 1 ? 's' : ''}: $${steps.join(',\\ ')}$.`,
  });
}

function listPower() {
  const n = pick([1, 2, 2, 3]);
  const A = ['a', 'b', 'c'].slice(0, n);
  const P = power(A);
  const nope = [
    P.filter((s) => s.length), // missing empty set
    P.filter((s) => s.length !== n), // missing A itself
    [...A.map((x) => x), ...P.filter((s) => s.length > 1)], // atoms instead of singletons
    P.filter((s) => s.length <= 1),
  ];
  return mc({
    prompt: `Let $A = ${texOf(A)}$. Which is $\\mathcal{P}(A)$?`,
    answer: $(texOf(P)),
    wrong: nope.map((x) => $(texOf(x))),
    explain: `$\\mathcal{P}(A)$ is the set of **all subsets** of $A$, including $\\varnothing$ and $A$ itself: $2^{${n}} = ${2 ** n}$ elements. Elements of $\\mathcal{P}(A)$ are sets, so write $\\{a\\}$, not $a$.`,
  });
}

function doublePower() {
  const A = ['a'];
  const P1 = power(A);
  const P2 = power(P1);
  const wrong = [
    P2.filter((s) => s.length), canon([[], ['a'], [[]], [['a']]]).filter((s) => key(s) !== key([[], ['a']])),
    canon([[], [[]], ['a']]),
  ];
  return chance(0.5)
    ? mc({
      prompt: 'Let $A = \\{a\\}$. Which is $\\mathcal{P}(\\mathcal{P}(A))$?',
      answer: $(texOf(P2)),
      wrong: wrong.map((x) => $(texOf(x))),
      explain: `$\\mathcal{P}(A) = ${texOf(P1)}$ has 2 elements, so $\\mathcal{P}(\\mathcal{P}(A))$ has $2^2 = 4$: every subset of $${texOf(P1)}$, namely $${texOf(P2)}$.`,
    })
    : mc({
      prompt: 'Let $A = \\{a, b\\}$. How many elements are in $\\mathcal{P}(\\mathcal{P}(A))$, and how many in $\\mathcal{P}(\\mathcal{P}(\\mathcal{P}(A)))$?',
      answer: '$16$ and $2^{16} = 65536$',
      wrong: ['$8$ and $16$', '$16$ and $32$', '$4$ and $16$', '$16$ and $256$'],
      explain: '$|A| = 2$, $|\\mathcal{P}(A)| = 2^2 = 4$, $|\\mathcal{P}(\\mathcal{P}(A))| = 2^4 = 16$, $|\\mathcal{P}(\\mathcal{P}(\\mathcal{P}(A)))| = 2^{16} = 65536$. This is sheet problem 8.',
    });
}

// ∈ vs ⊆, judged by actually building the sets.
function elementOrSubset() {
  const A = ['a', 'b'];
  const PA = power(A);
  const PPA = power(PA);
  const targets = [
    { name: 'A', set: A },
    { name: '\\mathcal{P}(A)', set: PA },
    { name: '\\mathcal{P}(\\mathcal{P}(A))', set: PPA },
  ];
  const objects = [
    'a', [], ['a'], ['a', 'b'], [[]], [['a']], [[], ['a']], [['a', 'b']], ['a', ['a']], [['b'], 'b'],
  ].map((o) => (isSet(o) ? canon(o.map((x) => (isSet(x) ? canon(x) : x))) : o));
  const t = pick(targets);
  const o = pick(objects);
  const rel = isSet(o) && chance(0.5) ? 'sub' : 'in';
  const truth = rel === 'in' ? member(o, t.set) : subset(o, t.set);
  const sym = rel === 'in' ? '\\in' : '\\subseteq';
  let why;
  if (rel === 'in') {
    why = truth
      ? `$${texOf(o)}$ is literally one of the elements of $${t.name}$.`
      : `$${texOf(o)}$ is not one of the listed elements of $${t.name}$.`;
  } else {
    why = truth
      ? `Every element of $${texOf(o)}$ is an element of $${t.name}$${o.length ? '' : ' (the empty set is a subset of every set)'}.`
      : `$${texOf(o.find((x) => !member(x, t.set)))}$ is in $${texOf(o)}$ but is not an element of $${t.name}$.`;
  }
  return tf({
    prompt: `Let $A = \\{a, b\\}$, so $\\mathcal{P}(A) = ${texOf(PA)}$. True or false: $$${texOf(o)} ${sym} ${t.name}$$`,
    truth,
    explain: `${why}\n\n**$\\in$** asks "is it one of the items?"; **$\\subseteq$** asks "is every item inside it also an item of the other set?"`,
  });
}

function countSubsets() {
  const n = int(3, 8);
  const kind = pick(['containing', 'excluding', 'size', 'proper']);
  const names = 'abcdefgh'.slice(0, n).split('');
  const A = `\\{${names.join(', ')}\\}`;
  if (kind === 'containing') {
    return num({ prompt: `$A = ${A}$. How many subsets of $A$ contain $a$?`, answer: 2 ** (n - 1), explain: `Include $a$, then choose freely for the other ${n - 1} elements: $2^{${n - 1}} = ${2 ** (n - 1)}$. Exactly half of all subsets.` });
  }
  if (kind === 'excluding') {
    return num({ prompt: `$A = ${A}$. How many subsets of $A$ contain neither $a$ nor $b$?`, answer: 2 ** (n - 2), explain: `Leave out $a$ and $b$, choose freely for the remaining ${n - 2}: $2^{${n - 2}} = ${2 ** (n - 2)}$.` });
  }
  if (kind === 'proper') {
    return num({ prompt: `$A = ${A}$. How many **proper** subsets does $A$ have?`, answer: 2 ** n - 1, explain: `All $2^{${n}} = ${2 ** n}$ subsets except $A$ itself: $${2 ** n - 1}$.` });
  }
  const k = int(1, n - 1);
  let c = 1; for (let i = 0; i < k; i++) c = (c * (n - i)) / (i + 1);
  return num({ prompt: `$A = ${A}$. How many elements of $\\mathcal{P}(A)$ have exactly ${k} element${k > 1 ? 's' : ''}?`, answer: c, explain: `Choose ${k} of the ${n} elements: $\\binom{${n}}{${k}} = ${c}$.` });
}

function product() {
  const m = int(1, 4), n = int(1, 4);
  const kind = pick(['size', 'power']);
  if (kind === 'size') {
    return num({ prompt: `$|A| = ${m}$ and $|B| = ${n}$. How many elements are in $A \\times B$?`, answer: m * n, explain: `Each of the ${m} first coordinates pairs with each of the ${n} second coordinates: $${m}\\cdot${n} = ${m * n}$.` });
  }
  return num({ prompt: `$|A| = ${m}$ and $|B| = ${n}$. How many elements are in $\\mathcal{P}(A \\times B)$?`, answer: 2n ** BigInt(m * n), explain: `$|A \\times B| = ${m * n}$, so $|\\mathcal{P}(A \\times B)| = 2^{${m * n}}$.` });
}

export default {
  id: 'powerset',
  title: 'Power sets',
  chapter: 6,
  sheet: [8],
  blurb: 'P(A), P(P(A)), sizes, and the difference between ∈ and ⊆.',
  kinds: {
    sizes: { label: 'How big is it?', gen: sizes },
    listPower: { label: 'Write out P(A)', gen: listPower },
    doublePower: { label: 'P(P(A))', gen: doublePower },
    elementOrSubset: { label: '∈ versus ⊆', gen: elementOrSubset },
    countSubsets: { label: 'Counting subsets', gen: countSubsets },
    product: { label: 'Cartesian products', gen: product },
  },
};
