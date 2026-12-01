// Sheet problem 6: sets like {x ∈ Z | ∃a ∈ Z (x = 5a + 2)}; membership, subset, equality.
import { int, pick, chance, shuffle } from '../core/rng.js';
import { mc, tf, multi, $ } from '../core/q.js';

const R = String.raw;
const mod = (a, m) => ((a % m) + m) % m;

/** A set {v ∈ Z | ∃w ∈ Z (v = m·w + c)}. */
function mk(name, v, w, m, c) { return { name, v, w, m, c }; }
const def = (S) => R`${S.name} = \{${S.v} \in \mathbb{Z} \mid \exists ${S.w} \in \mathbb{Z}\,(${S.v} = ${S.m}${S.w} ${S.c < 0 ? '-' : '+'} ${Math.abs(S.c)})\}`;
const inSet = (S, x) => mod(x - S.c, S.m) === 0;
const subset = (S, T) => S.m % T.m === 0 && mod(S.c - T.c, T.m) === 0;
const equal = (S, T) => S.m === T.m && mod(S.c - T.c, S.m) === 0;

function pair(kind) {
  // kind: 'sub' (S ⊆ T true), 'notsub', 'eq', 'any'
  const n = pick([2, 3, 4, 5, 6]);
  const k = pick([2, 3]);
  const r = int(0, n - 1);
  const A = mk('A', 'x', 'a', n, r + n * int(-1, 1));
  let B;
  if (kind === 'sub') B = mk('B', 'y', 'b', n * k, r + n * int(-3, 3)); // B ⊆ A
  else if (kind === 'eq') B = mk('B', 'y', 'b', n, r + n * pick([-2, -1, 1, 2]));
  else {
    // B not ⊆ A: wrong residue, or modulus not a multiple
    B = chance(0.5)
      ? mk('B', 'y', 'b', n * k, r + 1 + n * int(-2, 2))
      : mk('B', 'y', 'b', n + 1, r + int(-3, 3));
    if (subset(B, A)) B = mk('B', 'y', 'b', n * k, r + 1);
  }
  if (B.c === 0) B.c = B.m; // keep the "+ c" form readable
  if (A.c === 0) A.c = A.m;
  return [A, B];
}

function membership() {
  const S = mk('A', 'x', 'a', pick([3, 4, 5, 6, 7, 10]), int(-9, 9) || 2);
  const yes = chance(0.5);
  let x;
  do { x = int(-40, 60); } while (inSet(S, x) !== yes);
  const a = (x - S.c) / S.m;
  return tf({
    prompt: `$${def(S)}$. Is $${x} \\in A$?`,
    truth: yes,
    labels: ['Yes', 'No'],
    explain: yes
      ? `Yes: $${x} = ${S.m}\\cdot(${a}) ${S.c < 0 ? '-' : '+'} ${Math.abs(S.c)}$, and $${a}$ is an integer.`
      : `No: solving $${x} = ${S.m}a ${S.c < 0 ? '-' : '+'} ${Math.abs(S.c)}$ gives $a = \\frac{${x - S.c}}{${S.m}}$, not an integer. (Elements of $A$ leave remainder $${mod(S.c, S.m)}$ when divided by ${S.m}; $${x}$ leaves $${mod(x, S.m)}$.)`,
  });
}

function pickElements() {
  const S = mk('A', 'x', 'a', pick([3, 4, 5, 6, 7]), int(-6, 6) || 1);
  const opts = new Set();
  while (opts.size < 6) opts.add(int(-25, 35));
  // make sure at least one member and one non-member
  const arr = [...opts];
  arr[0] = S.m * int(-3, 5) + S.c;
  arr[1] = S.m * int(-3, 5) + S.c + 1;
  const uniq = [...new Set(arr)];
  return multi({
    prompt: `$${def(S)}$. Select **every** element of $A$.`,
    options: uniq.map((x) => ({ text: $(x), ok: inSet(S, x) })),
    explain: `$x \\in A$ exactly when $x - (${S.c})$ is a multiple of ${S.m}. ${uniq.map((x) => `$${x}$: ${inSet(S, x) ? `yes ($a = ${(x - S.c) / S.m}$)` : 'no'}`).join('; ')}.`,
  });
}

function subsetTF() {
  const kind = pick(['sub', 'notsub', 'flip']);
  let [A, B] = pair(kind === 'flip' ? 'sub' : kind);
  // flip: ask A ⊆ B when actually only B ⊆ A
  const ask = kind === 'flip' ? [A, B] : [B, A];
  const [S, T] = ask;
  const truth = subset(S, T);
  let why;
  if (truth) {
    const q = S.m / T.m, shift = (S.c - T.c) / T.m;
    why = `Take any $${S.v} \\in ${S.name}$: $${S.v} = ${S.m}${S.w} ${S.c < 0 ? '-' : '+'} ${Math.abs(S.c)} = ${T.m}(${q}${S.w} ${shift < 0 ? '-' : '+'} ${Math.abs(shift)}) ${T.c < 0 ? '-' : '+'} ${Math.abs(T.c)}$. Since $${q}${S.w} ${shift < 0 ? '-' : '+'} ${Math.abs(shift)}$ is an integer, $${S.v} \\in ${T.name}$.`;
  } else {
    let x = S.c; for (let t = -3; t < 10 && inSet(T, x); t++) x = S.m * t + S.c;
    why = `Counterexample: $${x} \\in ${S.name}$ (take $${S.w} = ${(x - S.c) / S.m}$), but $${x} \\notin ${T.name}$ because $\\frac{${x} - (${T.c})}{${T.m}} = \\frac{${x - T.c}}{${T.m}}$ is not an integer.`;
  }
  return tf({
    prompt: `$$${def(A)}$$ $$${def(B)}$$ Is $${S.name} \\subseteq ${T.name}$?`,
    truth,
    labels: ['True: prove it', 'False: counterexample'],
    explain: why,
  });
}

function counterexample() {
  const [A, B] = pair('notsub');
  // A ⊄ B? We need an element of B not in A (B ⊄ A).
  const good = [], bad = [];
  for (let t = -4; t <= 6; t++) { const y = B.m * t + B.c; (inSet(A, y) ? bad : good).push(y); }
  for (let t = -4; t <= 6; t++) { const x = A.m * t + A.c; if (inSet(B, x)) bad.push(x); else if (bad.length < 6) bad.push(x + (chance(0.5) ? 0 : 0)); }
  const notInB = []; for (let z = -20; z <= 30; z++) if (!inSet(B, z)) notInB.push(z);
  if (!good.length) return subsetTF();
  const answer = pick(good);
  const wrong = shuffle([...new Set([...bad.filter((v) => !(inSet(B, v) && !inSet(A, v))), ...shuffle(notInB).slice(0, 3)])]).filter((v) => v !== answer);
  return mc({
    prompt: `$$${def(A)}$$ $$${def(B)}$$ $B \\not\\subseteq A$. Which number is a counterexample: in $B$ but **not** in $A$?`,
    answer: $(answer),
    wrong: wrong.slice(0, 3).map($),
    explain: `$${answer} = ${B.m}\\cdot(${(answer - B.c) / B.m}) ${B.c < 0 ? '-' : '+'} ${Math.abs(B.c)} \\in B$, but $\\frac{${answer} - (${A.c})}{${A.m}}$ is not an integer, so $${answer} \\notin A$. A counterexample must be in the first set **and** outside the second.`,
  });
}

function witness() {
  const [A, B] = pair('sub'); // B ⊆ A
  const q = B.m / A.m, shift = (B.c - A.c) / A.m;
  const expr = (qq, ss) => `${qq === 1 ? '' : qq}b ${ss < 0 ? '-' : '+'} ${Math.abs(ss)}`.replace(' + 0', '').replace(' - 0', '');
  return mc({
    prompt: `To prove $B \\subseteq A$ where $$${def(A)}$$ $$${def(B)}$$ take $y = ${B.m}b ${B.c < 0 ? '-' : '+'} ${Math.abs(B.c)}$ and write it as $y = ${A.m}a ${A.c < 0 ? '-' : '+'} ${Math.abs(A.c)}$. What is $a$?`,
    answer: $(`a = ${expr(q, shift)}`),
    wrong: [$(`a = ${expr(q, shift + 1)}`), $(`a = ${expr(q, -shift)}`), $(`a = ${expr(q + 1, shift)}`), $(`a = ${expr(q, shift - 1)}`)],
    explain: `$${B.m}b ${B.c < 0 ? '-' : '+'} ${Math.abs(B.c)} = ${A.m}(${expr(q, shift)}) ${A.c < 0 ? '-' : '+'} ${Math.abs(A.c)}$. Check by expanding: $${A.m}\\cdot ${q}b = ${B.m}b$ and $${A.m}\\cdot(${shift}) + (${A.c}) = ${B.c}$. ✓ Since $a$ is an integer, $y \\in A$.`,
  });
}

function equality() {
  const yes = chance(0.55);
  const n = pick([4, 5, 6, 7, 8, 10, 12]);
  const r = int(1, n - 1);
  const B = mk('B', 'y', 'b', n, r - n * int(0, 2) || n + r);
  const C = mk('C', 'z', 'c', n, yes ? r + n * int(1, 2) : r + int(1, n - 1));
  if (B.c === C.c) C.c += n;
  const truth = equal(B, C);
  return tf({
    prompt: `$$${def(B)}$$ $$${def(C)}$$ Is $B = C$?`,
    truth,
    labels: ['Yes, B = C', 'No'],
    explain: truth
      ? `Both are "integers with remainder $${mod(B.c, n)}$ mod ${n}". Proof: $y = ${n}b ${B.c < 0 ? '-' : '+'} ${Math.abs(B.c)} = ${n}(b ${(B.c - C.c) / n < 0 ? '-' : '+'} ${Math.abs((B.c - C.c) / n)}) ${C.c < 0 ? '-' : '+'} ${Math.abs(C.c)}$, so $B \\subseteq C$; the same rewrite backwards gives $C \\subseteq B$. To show two sets are equal you show **both** inclusions.`
      : `$${C.c} \\in C$ (take $c = 0$), but $\\frac{${C.c} - (${B.c})}{${n}}$ is not an integer, so $${C.c} \\notin B$.`,
  });
}

function sheetLike() {
  // The sheet's exact sets, asked in random order.
  const A = mk('A', 'x', 'a', 5, 2), B = mk('B', 'y', 'b', 10, -3), C = mk('C', 'z', 'c', 10, 7);
  const qs = [
    { p: 'A \\subseteq B', t: false, e: '$2 \\in A$ ($a = 0$), but $2 = 10b - 3$ needs $b = \\frac12$. So $2 \\notin B$ and $A \\not\\subseteq B$.' },
    { p: 'B \\subseteq A', t: true, e: '$y = 10b - 3 = 5(2b - 1) + 2$, and $2b - 1 \\in \\mathbb{Z}$, so $y \\in A$.' },
    { p: 'B = C', t: true, e: '$10b - 3 = 10(b - 1) + 7$ gives $B \\subseteq C$; $10c + 7 = 10(c + 1) - 3$ gives $C \\subseteq B$.' },
    { p: 'C \\subseteq A', t: true, e: '$10c + 7 = 5(2c + 1) + 2$, so every element of $C$ is in $A$.' },
    { p: 'A \\subseteq C', t: false, e: '$2 \\in A$ but $2 = 10c + 7$ needs $c = -\\frac12$. So $2 \\notin C$.' },
    { p: 'A = B', t: false, e: '$A \\ne B$ since $2 \\in A$ but $2 \\notin B$.' },
  ];
  const q = pick(qs);
  return tf({
    prompt: `$$${def(A)}$$ $$${def(B)}$$ $$${def(C)}$$ Prove or disprove: $${q.p}$.`,
    truth: q.t, labels: ['True', 'False'], explain: q.e,
  });
}

const METHOD = [
  { q: 'To prove $X \\subseteq Y$ with the element method, you begin:', a: 'Suppose $x$ is any element of $X$. (Then show $x \\in Y$.)', w: ['Suppose $x$ is any element of $Y$.', 'Find one $x$ in both $X$ and $Y$.', 'Suppose $X \\not\\subseteq Y$.'], e: '$X \\subseteq Y$ means every element of $X$ is in $Y$, so take an arbitrary element of $X$.' },
  { q: 'To **disprove** $X \\subseteq Y$, it is enough to:', a: 'Find one element that is in $X$ but not in $Y$.', w: ['Find one element in $Y$ but not in $X$.', 'Show $X \\ne Y$.', 'Show $Y \\subseteq X$.'], e: 'A single counterexample disproves a "for all" statement, and it must be in $X$ and outside $Y$.' },
  { q: 'To prove $X = Y$ for sets, you show:', a: '$X \\subseteq Y$ and $Y \\subseteq X$.', w: ['$X \\subseteq Y$ only.', '$|X| = |Y|$.', 'Some element is in both.'], e: 'Set equality means each is a subset of the other.' },
];
function method() {
  const c = pick(METHOD);
  return mc({ prompt: c.q, answer: c.a, wrong: c.w, explain: c.e });
}

export default {
  id: 'setbuilder',
  title: 'Set-builder & subsets',
  chapter: 6,
  sheet: [6],
  blurb: 'Sets like {5a + 2}: membership, proving ⊆, counterexamples, equality.',
  kinds: {
    membership: { label: 'Is it an element?', gen: membership },
    pickElements: { label: 'Pick the elements', gen: pickElements },
    subsetTF: { label: 'Prove or disprove ⊆', gen: subsetTF },
    counterexample: { label: 'Find the counterexample', gen: counterexample },
    witness: { label: 'Rewrite to prove ⊆', gen: witness },
    equality: { label: 'Set equality', gen: equality },
    sheetLike: { label: 'The sheet\'s A, B, C', gen: sheetLike },
    method: { label: 'Element method', gen: method },
  },
};
