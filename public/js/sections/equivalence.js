// Sheet problem 14: equivalence relations and their classes.
import { int, pick, chance, shuffle, sample } from '../core/rng.js';
import { mc, num, multi, tf, order, $ } from '../core/q.js';

/** All strings of length L over {0..k-1}. */
function strings(k, L) {
  let out = [''];
  for (let i = 0; i < L; i++) out = out.flatMap((s) => Array.from({ length: k }, (_, c) => s + c));
  return out;
}

const INVARIANTS = [
  { d: 'the sum of the characters in $s$ equals the sum of the characters in $t$', f: (s) => [...s].reduce((a, c) => a + +c, 0), name: 'sum' },
  { d: '$s$ and $t$ have the same number of 1s', f: (s) => [...s].filter((c) => c === '1').length, name: 'number of 1s' },
  { d: '$s$ and $t$ have the same first character', f: (s) => s[0], name: 'first character' },
  { d: '$s$ and $t$ have the same last character', f: (s) => s[s.length - 1], name: 'last character' },
  { d: 'the sums of the characters of $s$ and $t$ have the same parity', f: (s) => [...s].reduce((a, c) => a + +c, 0) % 2, name: 'parity of the sum' },
  { d: '$s$ and $t$ have the same largest character', f: (s) => Math.max(...[...s].map(Number)), name: 'largest character' },
  { d: '$s$ and $t$ use the same number of distinct characters', f: (s) => new Set(s).size, name: 'number of distinct characters' },
];

function setup(sheet = chance(0.3)) {
  const k = sheet ? 3 : pick([2, 3]);
  const L = sheet ? 3 : pick([2, 3, 4].filter((l) => k ** l <= 81));
  const inv = sheet ? INVARIANTS[0] : pick(INVARIANTS);
  const S = strings(k, L);
  const classes = new Map();
  for (const s of S) { const v = inv.f(s); if (!classes.has(v)) classes.set(v, []); classes.get(v).push(s); }
  return { k, L, inv, S, classes };
}
const intro = ({ k, L, inv }) => `Let $S = \\{${Array.from({ length: k }, (_, i) => i).join(', ')}\\}^${L}$, the strings of length ${L} using ${Array.from({ length: k }, (_, i) => i).join(', ')}. For $s, t \\in S$, $s\\,R\\,t$ iff ${inv.d}.`;

/* The final's version: S = {0,1,2}^4 grouped by digit sum (nine classes). */
const S4 = strings(3, 4);
const sum4 = (s) => [...s].reduce((a, c) => a + +c, 0);
const INTRO4 = 'Let $S = \\{0, 1, 2\\}^4$ and $x\\,R\\,y$ iff the sum of the digits of $x$ equals the sum of the digits of $y$.';
export const final4Kinds = {
  classCount4: { label: 'How many classes in {0,1,2}⁴', gen: () => num({
    prompt: `${INTRO4} How many distinct equivalence classes does $R$ have?`, answer: 9,
    explain: 'Digit sums of four digits from $\\{0,1,2\\}$ range from $0$ ($0000$) to $8$ ($2222$), and every value in between occurs: $9$ classes.',
  }) },
  classSize4: { label: 'Class sizes in {0,1,2}⁴', gen: () => {
    const s = int(0, 8);
    const members = S4.filter((x) => sum4(x) === s);
    return num({
      prompt: `${INTRO4} How many strings are in the class of strings with digit sum ${s}?`, answer: members.length,
      explain: `${members.length <= 10 ? `$\\{${members.join(', ')}\\}$: ` : ''}${members.length} strings. All nine sizes: $1, 4, 10, 16, 19, 16, 10, 4, 1$, which add to $81 = 3^4$.`,
    });
  } },
  classList4: { label: 'List a class in {0,1,2}⁴', gen: () => {
    const s = pick([0, 1, 2, 6, 7, 8]);
    const members = S4.filter((x) => sum4(x) === s);
    const near = S4.filter((x) => Math.abs(sum4(x) - s) === 1);
    const show = (xs) => `$\\{${xs.join(', ')}\\}$`;
    const wrong = [show(members.slice(1)), show([...members, pick(near)]), show(S4.filter((x) => sum4(x) === (s < 4 ? s + 1 : s - 1)))];
    if (members.length > 2) wrong.push(show(members.slice(0, -2)));
    return mc({
      prompt: `${INTRO4} Which is the equivalence class of strings with digit sum ${s}?`, answer: show(members), wrong,
      explain: `Every string of four digits from $\\{0,1,2\\}$ whose digits add to ${s}: ${show(members)}.`,
    });
  } },
};

function numClasses() {
  const x = setup();
  const vals = [...x.classes.keys()].sort((a, b) => (a < b ? -1 : 1));
  return num({
    prompt: `${intro(x)} How many distinct equivalence classes does $R$ have?`,
    answer: x.classes.size,
    explain: `Each class is one possible value of the ${x.inv.name}. The possible values are ${vals.join(', ')}: ${x.classes.size} classes.${x.inv === INVARIANTS[0] && x.k === 3 && x.L === 3 ? ' (Sheet 14(b): sums 0 through 6, so 7 classes.)' : ''}`,
  });
}

function classSize() {
  const x = setup();
  const s = pick(x.S);
  const cls = x.classes.get(x.inv.f(s));
  return num({
    prompt: `${intro(x)} How many strings are in the class $[${s}]$?`,
    answer: cls.length,
    explain: `$[${s}]$ is every string with the same ${x.inv.name} as $${s}$ (${x.inv.f(s)}): ${cls.length <= 12 ? `$\\{${cls.join(', ')}\\}$` : `${cls.length} strings`}.`,
  });
}

function classMembers() {
  const x = setup();
  const s = pick(x.S);
  const v = x.inv.f(s);
  const ins = x.classes.get(v).filter((t) => t !== s);
  const outs = x.S.filter((t) => x.inv.f(t) !== v);
  const picks = shuffle([...sample(ins, Math.min(ins.length, int(1, 3))), ...sample(outs, Math.min(outs.length, int(2, 3)))]);
  if (!picks.length) return numClasses();
  return multi({
    prompt: `${intro(x)} Which strings are in $[${s}]$?`,
    options: picks.map((t) => ({ text: $(t), ok: x.inv.f(t) === v })),
    explain: `$${s}$ has ${x.inv.name} ${v}. ${picks.map((t) => `$${t}$: ${x.inv.f(t)}`).join('; ')}.`,
  });
}

function listClasses() {
  const x = setup(true);
  const show = [...x.classes.entries()].sort((a, b) => a[0] - b[0]);
  const v = pick(show);
  const right = `\\{${v[1].join(', ')}\\}`;
  const others = show.filter((c) => c !== v).map((c) => `\\{${c[1].join(', ')}\\}`);
  const tweak = v[1].length > 1 ? `\\{${v[1].slice(1).join(', ')}\\}` : `\\{${v[1][0]}, ${x.S.find((t) => x.inv.f(t) !== v[0])}\\}`;
  return mc({
    prompt: `${intro(x)} Which is the equivalence class of strings whose characters sum to ${v[0]}?`,
    answer: $(right), wrong: [$(tweak), ...others.slice(0, 2).map($)],
    explain: `All strings of length 3 over $\\{0,1,2\\}$ with digit sum ${v[0]}: $${right}$. The 7 classes (sums 0 to 6) have sizes ${show.map((c) => c[1].length).join(', ')}, which add to $27 = 3^3$.`,
  });
}

function whyEquivalence() {
  return order({
    prompt: 'Order the proof that "$s\\,R\\,t$ iff the sum of the characters of $s$ equals that of $t$" is an equivalence relation.',
    steps: [
      'Reflexive: every $s$ has the same sum as itself, so $s\\,R\\,s$.',
      'Symmetric: if $\\text{sum}(s) = \\text{sum}(t)$ then $\\text{sum}(t) = \\text{sum}(s)$, so $t\\,R\\,s$.',
      'Transitive: if $\\text{sum}(s) = \\text{sum}(t)$ and $\\text{sum}(t) = \\text{sum}(u)$, then $\\text{sum}(s) = \\text{sum}(u)$.',
      'So $R$ is reflexive, symmetric and transitive: an equivalence relation.',
    ],
    explain: 'Any relation of the form "$f(s) = f(t)$" is an equivalence relation, because equality itself is reflexive, symmetric and transitive.',
  });
}

const NOT_EQUIV = [
  { d: '$s$ and $t$ differ in exactly one position', t: false, e: 'Not reflexive: $s$ differs from itself in zero positions.' },
  { d: '$s$ and $t$ share at least one character in the same position', t: false, e: 'Not transitive: $00\\,R\\,01$ and $01\\,R\\,11$, but $00$ and $11$ share nothing.' },
  { d: 'the sum of $s$ is less than or equal to the sum of $t$', t: false, e: 'Not symmetric: $00\\,R\\,11$ but not $11\\,R\\,00$.' },
  { d: '$s$ and $t$ have the same number of 0s', t: true, e: 'It has the form $f(s) = f(t)$ with $f$ = number of 0s, so it is an equivalence relation.' },
  { d: '$s$ and $t$ are reverses of each other', t: false, e: 'Not reflexive: $01$ is not its own reverse. (It is symmetric.)' },
  { d: '$s$ is a rearrangement of the characters of $t$', t: true, e: 'Same multiset of characters: an "$f(s) = f(t)$" relation, so it is an equivalence relation.' },
];
function isEquivalence() {
  const c = pick(NOT_EQUIV);
  return tf({ prompt: `On strings of length 2 or more over $\\{0,1,2\\}$, define $s\\,R\\,t$ iff ${c.d}. Is $R$ an equivalence relation?`, truth: c.t, labels: ['Yes', 'No'], explain: c.e });
}

function congruence() {
  const n = int(3, 9);
  const r = int(0, n - 1);
  const kind = pick(['member', 'count', 'pairs']);
  if (kind === 'count') return num({ prompt: `How many distinct equivalence classes does congruence mod ${n} have on $\\mathbb{Z}$?`, answer: n, explain: `One class per remainder: $[0], [1], \\dots, [${n - 1}]$.` });
  if (kind === 'pairs') {
    const sizes = []; let total = 6; const m = int(2, 3);
    for (let i = 0; i < m - 1; i++) { const s = int(1, total - (m - 1 - i)); sizes.push(s); total -= s; }
    sizes.push(total);
    let at = 1; const parts = sizes.map((s) => { const p = Array.from({ length: s }, (_, i) => at + i); at += s; return p; });
    const count = sizes.reduce((a, s) => a + s * s, 0);
    return num({
      prompt: `An equivalence relation on $\\{1, \\dots, 6\\}$ has classes ${parts.map((p) => `$\\{${p.join(', ')}\\}$`).join(', ')}. How many ordered pairs $(x, y)$ are in the relation?`,
      answer: count,
      explain: `Within each class every pair is related: a class of size $k$ gives $k^2$ pairs. $${sizes.map((s) => `${s}^2`).join(' + ')} = ${count}$.`,
    });
  }
  const x = int(-30, 40);
  return tf({
    prompt: `In congruence mod ${n}, is $${x} \\in [${r}]$?`,
    truth: (((x - r) % n) + n) % n === 0, labels: ['Yes', 'No'],
    explain: `$${x} - ${r} = ${x - r}$, which ${(x - r) % n === 0 ? 'is' : 'is not'} a multiple of ${n}. ($${x}$ has remainder $${((x % n) + n) % n}$.)`,
  });
}

export default {
  id: 'equivalence',
  title: 'Equivalence classes',
  chapter: 6,
  sheet: [14],
  blurb: 'Strings in {0,1,2}³ grouped by digit sum, and other partitions: count and list the classes.',
  kinds: {
    numClasses: { label: 'How many classes', gen: numClasses },
    classSize: { label: 'Size of a class', gen: classSize },
    classMembers: { label: 'Who is in [s]?', gen: classMembers },
    listClasses: { label: 'Write out a class', gen: listClasses },
    whyEquivalence: { label: 'Prove it\'s an equivalence', gen: whyEquivalence },
    isEquivalence: { label: 'Equivalence or not?', gen: isEquivalence },
    congruence: { label: 'Congruence mod n', gen: congruence },
  },
};
