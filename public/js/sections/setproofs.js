// Sheet problem 9 (and 6): prove or disprove statements about all sets.
// Truth is decided by brute force: a statement about A, B, C only depends on which of the
// 8 Venn regions are nonempty, so we try all 256 patterns.
import { int, pick, chance, shuffle } from '../core/rng.js';
import { mc, tf, order, $ } from '../core/q.js';
import { mask, tex, v, U, I, D, Cm, randomExpr, vars, NAMES } from '../core/setexpr.js';

const A = v('A'), B = v('B'), C = v('C');
const EMPTY = { op: 'empty' };

// Atomic relations: X ⊆ Y, X = Y, and their negations.
const sub = (x, y) => ({ rel: 'sub', x, y });
const nsub = (x, y) => ({ rel: 'nsub', x, y });
const eq = (x, y) => ({ rel: 'eq', x, y });

function holds(atom, Z) {
  const mx = mask(atom.x, 3) & Z, my = mask(atom.y, 3) & Z;
  if (atom.rel === 'sub') return (mx & ~my) === 0;
  if (atom.rel === 'nsub') return (mx & ~my) !== 0;
  return mx === my;
}
const relTex = (a) => `${tex(a.x)} ${a.rel === 'sub' ? '\\subseteq' : a.rel === 'nsub' ? '\\not\\subseteq' : '='} ${tex(a.y)}`;

/** Search all 256 nonempty-region patterns for a counterexample. */
function counter(stmt) {
  const pats = shuffle(Array.from({ length: 256 }, (_, i) => i)).sort((a, b) => popcount(a) - popcount(b));
  for (const Z of pats) {
    if (stmt.if.every((c) => holds(c, Z)) && !holds(stmt.then, Z)) return Z;
  }
  return null;
}
const popcount = (x) => { let c = 0; while (x) { c += x & 1; x >>= 1; } return c; };

/** Turn a region pattern into concrete small sets: region r gets the element r+1 when nonempty. */
function concrete(Z, used) {
  const els = [];
  for (let r = 0; r < 8; r++) if (Z & (1 << r)) els.push(r);
  // renumber 1..k
  const label = new Map(els.map((r, i) => [r, i + 1]));
  const out = {};
  for (const name of used) {
    const bit = NAMES.indexOf(name);
    out[name] = els.filter((r) => r & (1 << bit)).map((r) => label.get(r));
  }
  out.U = els.map((r) => label.get(r));
  return out;
}
const setTex = (s) => (s.length ? `\\{${s.join(', ')}\\}` : '\\varnothing');
const usedNames = (stmt) => { const s = new Set(); for (const a of [...stmt.if, stmt.then]) { vars(a.x, s); vars(a.y, s); } return NAMES.filter((x) => s.has(x)); };

function stmtTex(stmt) {
  const names = usedNames(stmt).join(', ');
  const body = stmt.if.length ? `if ${stmt.if.map((c) => `$${relTex(c)}$`).join(' and ')}, then $${relTex(stmt.then)}$` : `$${relTex(stmt.then)}$`;
  return `For all sets ${names.replace(/, (\w)$/, ' and $1')}: ${body}.`;
}

const BANK = [
  { if: [sub(A, B)], then: sub(Cm(B), Cm(A)) },
  { if: [nsub(A, B), nsub(B, C)], then: nsub(A, C) },
  { if: [sub(A, B), sub(B, C)], then: sub(A, C) },
  { if: [], then: sub(I(A, B), A) },
  { if: [], then: sub(A, U(A, B)) },
  { if: [], then: eq(U(D(A, B), D(B, A)), U(A, B)) },
  { if: [], then: eq(D(A, U(B, C)), I(D(A, B), D(A, C))) },
  { if: [], then: eq(Cm(U(A, B)), I(Cm(A), Cm(B))) },
  { if: [], then: eq(Cm(I(A, B)), I(Cm(A), Cm(B))) },
  { if: [], then: eq(D(A, D(B, C)), D(D(A, B), C)) },
  { if: [], then: eq(U(A, I(B, C)), I(U(A, B), C)) },
  { if: [], then: eq(U(A, I(B, C)), I(U(A, B), U(A, C))) },
  { if: [sub(A, B)], then: eq(U(A, B), B) },
  { if: [sub(A, B)], then: sub(I(A, C), I(B, C)) },
  { if: [sub(I(A, C), I(B, C))], then: sub(A, B) },
  { if: [eq(U(A, C), U(B, C))], then: eq(A, B) },
  { if: [eq(U(A, C), U(B, C)), eq(I(A, C), I(B, C))], then: eq(A, B) },
  { if: [eq(I(A, B), EMPTY)], then: sub(A, Cm(B)) },
  { if: [eq(D(A, B), EMPTY)], then: sub(A, B) },
  { if: [sub(A, B)], then: sub(Cm(A), Cm(B)) },
  { if: [], then: eq(D(A, B), I(A, Cm(B))) },
  { if: [], then: eq(D(U(A, B), C), U(D(A, C), D(B, C))) },
  { if: [], then: eq(I(U(A, B), B), B) },
  { if: [], then: eq(U(D(A, B), I(A, B)), A) },
  { if: [sub(A, C), sub(B, C)], then: sub(U(A, B), C) },
  { if: [nsub(A, B)], then: nsub(B, A) },
  { if: [sub(A, B), nsub(A, C)], then: nsub(B, C) },
  { if: [], then: sub(D(A, C), D(A, B)) },
];

function randomStmt() {
  for (let i = 0; i < 100; i++) {
    const n = chance(0.5) ? 2 : 3;
    const x = randomExpr(n, int(1, 2)), y = randomExpr(n, int(0, 2));
    if (tex(x) === tex(y)) continue;
    const stmt = { if: chance(0.3) ? [sub(A, B)] : [], then: chance(0.5) ? eq(x, y) : sub(x, y) };
    return stmt;
  }
  return pick(BANK);
}

const getStmt = () => (chance(0.6) ? pick(BANK) : randomStmt());

function explainTrue(stmt) {
  const t = stmt.then;
  if (t.rel === 'sub') return `Element method: take any $x \\in ${tex(t.x)}$${stmt.if.length ? ', using the hypothesis' : ''}, and follow the definitions to show $x \\in ${tex(t.y)}$. Drawing the Venn diagram first shows *why*: the region for $${tex(t.x)}$ sits inside the region for $${tex(t.y)}$${stmt.if.length ? ' once the regions the hypothesis forces to be empty are removed' : ''}.`;
  if (t.rel === 'nsub') return 'Every pattern of sets that satisfies the hypotheses makes the conclusion hold.';
  return `Show both inclusions, $${tex(t.x)} \\subseteq ${tex(t.y)}$ and $${tex(t.y)} \\subseteq ${tex(t.x)}$, with the element method. On a Venn diagram both sides shade exactly the same regions${stmt.if.length ? ' (given the hypothesis)' : ''}.`;
}

function explainFalse(stmt, Z) {
  const c = concrete(Z, usedNames(stmt));
  const sets = usedNames(stmt).map((n) => `${n} = ${setTex(c[n])}`).join(',\\ ');
  const parts = [...stmt.if.map((h) => `$${relTex(h)}$ ✓`), `but $${relTex(stmt.then)}$ fails: $${tex(stmt.then.x)} = ${setTex(evalSet(stmt.then.x, c))}$, $${tex(stmt.then.y)} = ${setTex(evalSet(stmt.then.y, c))}$`];
  return `Counterexample with universe $U = ${setTex(c.U)}$: $${sets}$. Then ${parts.join(', ')}.`;
}

function evalSet(e, c) {
  const Uv = c.U;
  const has = (ex, x) => {
    switch (ex.op) {
      case 'var': return (c[ex.name] || []).includes(x);
      case 'cup': return has(ex.a, x) || has(ex.b, x);
      case 'cap': return has(ex.a, x) && has(ex.b, x);
      case 'minus': return has(ex.a, x) && !has(ex.b, x);
      case 'comp': return !has(ex.a, x);
      default: return false;
    }
  };
  return Uv.filter((x) => has(e, x));
}

function proveOrDisprove() {
  const stmt = getStmt();
  const Z = counter(stmt);
  return tf({
    prompt: `Prove or disprove: ${stmtTex(stmt)}`,
    truth: Z === null,
    labels: ['True: it can be proved', 'False: there is a counterexample'],
    explain: Z === null ? explainTrue(stmt) : explainFalse(stmt, Z),
  });
}

function pickCounterexample() {
  let stmt, Z;
  for (let i = 0; i < 50; i++) { stmt = getStmt(); Z = counter(stmt); if (Z !== null) break; }
  if (Z === null) return proveOrDisprove();
  const names = usedNames(stmt);
  const show = (z) => { const c = concrete(z, names); return names.map((n) => `$${n} = ${setTex(c[n])}$`).join(', '); };
  const good = show(Z);
  const wrong = [];
  for (const maxPop of [4, 8]) {
    for (const z of shuffle(Array.from({ length: 256 }, (_, i) => i))) {
      if (wrong.length >= 3) break;
      const isCounter = stmt.if.every((c) => holds(c, z)) && !holds(stmt.then, z);
      const s = show(z);
      if (!isCounter && s !== good && !wrong.includes(s) && popcount(z) <= maxPop && popcount(z) >= 1) wrong.push(s);
    }
  }
  if (!wrong.length) return proveOrDisprove();
  return mc({
    prompt: `The statement is false: ${stmtTex(stmt)} Which choice is a counterexample? (Universe: the numbers listed.)`,
    answer: good, wrong,
    explain: `${explainFalse(stmt, Z)}\n\nA counterexample has to make every "if" part true and the "then" part false. The other choices either break a hypothesis or satisfy the conclusion.`,
  });
}

// The two sheet statements, proof by steps.
function orderProof() {
  const which = pick(['9a', 'trans', 'demorgan']);
  if (which === '9a') {
    return order({
      prompt: 'Order the proof: for all sets $A, B$, if $A \\subseteq B$ then $B^c \\subseteq A^c$.',
      steps: [
        'Suppose $A \\subseteq B$, and let $x \\in B^c$.',
        'Then $x \\notin B$.',
        'If $x$ were in $A$, then $x \\in B$ (since $A \\subseteq B$), a contradiction.',
        'So $x \\notin A$, i.e. $x \\in A^c$.',
        'Hence $B^c \\subseteq A^c$.',
      ],
      explain: 'Start with an arbitrary element of the left set $B^c$, end by showing it is in $A^c$.',
    });
  }
  if (which === 'trans') {
    return order({
      prompt: 'Order the proof: if $A \\subseteq B$ and $B \\subseteq C$, then $A \\subseteq C$.',
      steps: ['Suppose $A \\subseteq B$ and $B \\subseteq C$.', 'Let $x \\in A$.', 'Since $A \\subseteq B$, $x \\in B$.', 'Since $B \\subseteq C$, $x \\in C$.', 'So every element of $A$ is in $C$: $A \\subseteq C$.'],
      explain: 'Element method: arbitrary $x$ in $A$, chain through $B$ to $C$.',
    });
  }
  return order({
    prompt: 'Order the proof of $(A \\cup B)^c \\subseteq A^c \\cap B^c$.',
    steps: ['Let $x \\in (A \\cup B)^c$.', 'Then $x \\notin A \\cup B$.', 'So $x \\notin A$ and $x \\notin B$.', 'So $x \\in A^c$ and $x \\in B^c$.', 'Therefore $x \\in A^c \\cap B^c$.'],
    explain: '"Not in $A$ or $B$" means "not in $A$ and not in $B$." The reverse inclusion is the same steps backwards, giving De Morgan\'s law.',
  });
}

const NAMES_BANK = [
  { e: '(A \\cup B)^c = A^c \\cap B^c', a: 'De Morgan\'s law', },
  { e: 'A \\cap (B \\cup C) = (A \\cap B) \\cup (A \\cap C)', a: 'Distributive law' },
  { e: 'A \\cup (A \\cap B) = A', a: 'Absorption law' },
  { e: 'A - B = A \\cap B^c', a: 'Set difference law' },
  { e: '(A^c)^c = A', a: 'Double complement law' },
  { e: 'A \\cup B = B \\cup A', a: 'Commutative law' },
  { e: 'A \\cup A^c = U', a: 'Complement law' },
];
function lawName() {
  const it = pick(NAMES_BANK);
  return mc({
    prompt: `Which law is this? $$${it.e}$$`,
    answer: it.a,
    wrong: NAMES_BANK.filter((x) => x.a !== it.a).map((x) => x.a),
    explain: `$${it.e}$ is the ${it.a.toLowerCase()}.`,
  });
}

function sheet9b() {
  return mc({
    prompt: 'Sheet 9(b): "For all sets $A, B, C$, if $A \\not\\subseteq B$ and $B \\not\\subseteq C$, then $A \\not\\subseteq C$." Which is a valid counterexample?',
    answer: '$A = \\{1\\},\\ B = \\{2\\},\\ C = \\{1\\}$',
    wrong: ['$A = \\{1\\},\\ B = \\{2\\},\\ C = \\{3\\}$', '$A = \\{1\\},\\ B = \\{1, 2\\},\\ C = \\{1\\}$', '$A = \\{1, 2\\},\\ B = \\{2\\},\\ C = \\{2\\}$'],
    explain: 'With $A = \\{1\\}, B = \\{2\\}, C = \\{1\\}$: $A \\not\\subseteq B$ ✓ ($1 \\notin B$), $B \\not\\subseteq C$ ✓ ($2 \\notin C$), yet $A \\subseteq C$. So the statement is false. "Not a subset" is not transitive.',
  });
}

export default {
  id: 'setproofs',
  title: 'Proving set statements',
  chapter: 6,
  sheet: [9],
  blurb: 'Prove or disprove for all sets: element method, contrapositive, counterexamples.',
  kinds: {
    proveOrDisprove: { label: 'Prove or disprove', gen: proveOrDisprove },
    pickCounterexample: { label: 'Pick the counterexample', gen: pickCounterexample },
    orderProof: { label: 'Order the proof', gen: orderProof },
    sheet9b: { label: 'Sheet 9(b)', gen: sheet9b },
    lawName: { label: 'Name the law', gen: lawName },
  },
};
