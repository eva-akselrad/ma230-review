// Final problems 13-16: counting multiples, the multiplication rule, inclusion-exclusion, conditional probability.
import { int, pick, chance, shuffle } from '../../core/rng.js';
import { Frac } from '../../core/frac.js';
import { mc, num, $ } from '../../core/q.js';

const B = BigInt;
const multiplesIn = (k, lo, hi) => Math.floor(hi / k) - Math.floor((lo - 1) / k);
const pct = (f) => `${(Number(f.n) / Number(f.d) * 100).toFixed(1)}\\%`;
/** A probability as a multiple-choice label: fraction and percent. */
const probLabel = (f) => `$${f.tex()} \\approx ${pct(f)}$`;

/* ---------- Problem 13: multiples and simple probability ---------- */
function countMultiples() {
  const k = pick([3, 4, 6, 7, 8, 9, 11, 12, 13, 15]);
  const kind = pick(['3digit', '3digit', 'range', '2digit', '4digit']);
  let lo, hi, what;
  if (kind === '3digit') { lo = 100; hi = 999; what = 'three-digit integers'; }
  else if (kind === '2digit') { lo = 10; hi = 99; what = 'two-digit integers'; }
  else if (kind === '4digit') { lo = 1000; hi = 9999; what = 'four-digit integers'; }
  else { lo = int(10, 200); hi = lo + int(100, 900); what = `integers from ${lo} to ${hi}`; }
  const c = multiplesIn(k, lo, hi);
  const first = Math.ceil(lo / k) * k, last = Math.floor(hi / k) * k;
  return num({
    prompt: `How many ${what} are multiples of ${k}?`,
    answer: c,
    explain: `The multiples run from $${first} = ${k}\\cdot ${first / k}$ to $${last} = ${k}\\cdot ${last / k}$, so there are $${last / k} - ${first / k} + 1 = ${c}$. (Or: $\\lfloor ${hi}/${k} \\rfloor - \\lfloor ${lo - 1}/${k} \\rfloor$.)${k === 6 && kind === '3digit' ? ' Sheet 13(a): 150.' : ''}`,
  });
}

function probMultiple() {
  const k = pick([3, 4, 5, 6, 7, 8, 9, 11, 12]);
  const c = multiplesIn(k, 100, 999);
  const f = new Frac(c, 900);
  const wrong = [new Frac(c, 999), new Frac(1, k), new Frac(c + 1, 900), new Frac(c - 1, 900), new Frac(c, 1000)].filter((w) => !w.eq(f));
  return mc({
    prompt: `A positive three-digit integer is chosen at random. What is the probability it is a multiple of ${k}?`,
    answer: probLabel(f), wrong: [...new Set(wrong.map(probLabel))].filter((w) => w !== probLabel(f)),
    explain: `There are $999 - 100 + 1 = 900$ three-digit integers and ${c} multiples of ${k} among them, so the probability is $\\frac{${c}}{900} \\approx ${pct(f)}$.${k === 6 || k === 7 ? ` (Sheet 13: ${k === 6 ? '16.7%' : '14.2%'}.)` : ''}`,
  });
}

function probOrMultiple() {
  const [a, b] = pick([[2, 3], [3, 5], [2, 5], [4, 6], [3, 7], [5, 7]]);
  const l = a * b / gcd(a, b);
  const lo = 1, hi = pick([100, 200, 500, 1000]);
  const both = multiplesIn(l, lo, hi), ca = multiplesIn(a, lo, hi), cb = multiplesIn(b, lo, hi);
  return num({
    prompt: `How many integers from 1 to ${hi} are divisible by ${a} or ${b}?`,
    answer: ca + cb - both,
    explain: `Inclusion–exclusion: $${ca} + ${cb} - ${both} = ${ca + cb - both}$, where ${both} counts multiples of $\\operatorname{lcm}(${a}, ${b}) = ${l}$ (counted twice otherwise).`,
  });
}
const gcd = (x, y) => (y ? gcd(y, x % y) : x);

/* ---------- Problem 14: the multiplication rule ---------- */
const POW = (b, e) => (e === 0 ? '' : e === 1 ? `${b}` : `${b}^{${e}}`);
const fall = (n, k) => { let s = []; for (let i = 0; i < k; i++) s.push(n - i); return s; };
const prod = (xs) => xs.reduce((p, x) => p * B(x), 1n);
const join = (...xs) => xs.filter(Boolean).join(' \\cdot ');

function plates() {
  const L = pick([3, 4, 4, 3]), D = pick([3, 3, 4, 2]);
  const kind = pick(['all', 'startEnd', 'prefix', 'distinct', 'prefixDistinct', 'noRepeatLetters', 'atLeastOneRepeat']);
  const shape = `${L} letters followed by ${D} digits`;
  let q, ans, tex, wrong;
  if (kind === 'all') {
    q = 'How many different plates are possible?';
    ans = B(26) ** B(L) * B(10) ** B(D); tex = join(POW(26, L), POW(10, D));
    wrong = [[join(POW(26, L), POW(10, D - 1)), 0n], [`${26 * L} \\cdot ${10 * D}`, B(26 * L * 10 * D)], [join(fall(26, L).join(' \\cdot '), fall(10, D).join(' \\cdot ')), prod([...fall(26, L), ...fall(10, D)])], [POW(36, L + D), B(36) ** B(L + D)]];
  } else if (kind === 'startEnd') {
    q = 'How many plates begin with A and end with 0?';
    ans = B(26) ** B(L - 1) * B(10) ** B(D - 1); tex = join(POW(26, L - 1), POW(10, D - 1));
    wrong = [[join(POW(26, L), POW(10, D)), B(26) ** B(L) * B(10) ** B(D)], [join(POW(25, L - 1), POW(9, D - 1)), B(25) ** B(L - 1) * B(9) ** B(D - 1)], [join(POW(26, L - 1), POW(10, D)), B(26) ** B(L - 1) * B(10) ** B(D)]];
  } else if (kind === 'prefix') {
    const word = pick(L === 4 ? ['TGIF', 'MATH', 'LOGIC'.slice(0, 4)] : ['CAT', 'SET', 'MOD']);
    q = `How many plates begin with ${word}?`;
    ans = B(10) ** B(D); tex = POW(10, D);
    wrong = [[POW(26, L), B(26) ** B(L)], [join(POW(26, L), POW(10, D)), B(26) ** B(L) * B(10) ** B(D)], [`${10 * D}`, B(10 * D)], [fall(10, D).join(' \\cdot '), prod(fall(10, D))]];
  } else if (kind === 'distinct') {
    q = 'How many plates have all letters distinct and all digits distinct?';
    ans = prod([...fall(26, L), ...fall(10, D)]); tex = [...fall(26, L), ...fall(10, D)].join(' \\cdot ');
    wrong = [[join(POW(26, L), POW(10, D)), B(26) ** B(L) * B(10) ** B(D)], [[...fall(26, L), ...fall(10, D).map((x) => x - 1)].join(' \\cdot '), prod([...fall(26, L), ...fall(9, D)])], [[...fall(26, L)].join(' \\cdot ') + ` \\cdot ${POW(10, D)}`, prod(fall(26, L)) * B(10) ** B(D)]];
  } else if (kind === 'prefixDistinct') {
    q = 'How many plates begin with AB and have all letters distinct and all digits distinct?';
    ans = prod([...fall(24, L - 2), ...fall(10, D)]); tex = [...fall(24, L - 2), ...fall(10, D)].join(' \\cdot ');
    wrong = [[[...fall(26, L - 2), ...fall(10, D)].join(' \\cdot '), prod([...fall(26, L - 2), ...fall(10, D)])], [[...fall(26, L), ...fall(10, D)].join(' \\cdot '), prod([...fall(26, L), ...fall(10, D)])], [join(POW(24, L - 2), POW(10, D)), B(24) ** B(L - 2) * B(10) ** B(D)]];
  } else if (kind === 'noRepeatLetters') {
    q = 'How many plates have no repeated letter (digits may repeat)?';
    ans = prod(fall(26, L)) * B(10) ** B(D); tex = `${fall(26, L).join(' \\cdot ')} \\cdot ${POW(10, D)}`;
    wrong = [[join(POW(26, L), POW(10, D)), B(26) ** B(L) * B(10) ** B(D)], [[...fall(26, L), ...fall(10, D)].join(' \\cdot '), prod([...fall(26, L), ...fall(10, D)])], [join(POW(25, L), POW(10, D)), B(25) ** B(L) * B(10) ** B(D)]];
  } else {
    q = 'How many plates have at least one repeated letter?';
    ans = (B(26) ** B(L) - prod(fall(26, L))) * B(10) ** B(D); tex = `(${POW(26, L)} - ${fall(26, L).join(' \\cdot ')}) \\cdot ${POW(10, D)}`;
    wrong = [[`${fall(26, L).join(' \\cdot ')} \\cdot ${POW(10, D)}`, prod(fall(26, L)) * B(10) ** B(D)], [`${POW(26, L)} - ${fall(26, L).join(' \\cdot ')}`, B(26) ** B(L) - prod(fall(26, L))], [join(POW(25, L), POW(10, D)), B(25) ** B(L) * B(10) ** B(D)]];
  }
  return num({
    prompt: `License plates have ${shape}. ${q}`,
    answer: ans, answerText: `$${tex}$`, wrong,
    explain: `Multiplication rule: fill the positions one at a time and multiply the number of choices for each. $${tex}$.${kind === 'atLeastOneRepeat' ? ' "At least one repeat" is everything minus "no repeats".' : ''}${kind === 'prefixDistinct' ? ' A and B are used, so the remaining letters come from 24.' : ''}`,
  });
}

function multRule() {
  const items = [
    () => { const n = int(3, 8), k = int(2, 4); return { q: `A menu has ${n} starters and ${k} desserts. How many meals of one starter and one dessert?`, a: n * k, e: `$${n} \\cdot ${k} = ${n * k}$.` }; },
    () => { const n = int(4, 9); const a = fall(n, 3).reduce((p, x) => p * x, 1); return { q: `How many ways can gold, silver and bronze be awarded among ${n} runners?`, a, e: `Order matters, no repeats: $${fall(n, 3).join(' \\cdot ')} = ${a}$.` }; },
    () => { const k = int(3, 5); return { q: `How many bit strings of length ${k + 3} start with 1 and end with 00?`, a: 2 ** k, e: `Only the middle ${k} bits are free: $2^{${k}} = ${2 ** k}$.` }; },
    () => { const n = int(4, 7); let f = 1; for (let i = 2; i <= n; i++) f *= i; return { q: `How many ways can ${n} people stand in a line?`, a: f, e: `$${n}! = ${f}$.` }; },
    () => { const d = int(3, 4); return { q: `How many ${d}-digit PINs (digits 0 to 9) have no repeated digit?`, a: prod(fall(10, d)), e: `$${fall(10, d).join(' \\cdot ')}$.` }; },
  ];
  const it = pick(items)();
  return num({ prompt: it.q, answer: it.a, explain: it.e });
}

/* ---------- Possibility trees ---------- */
const countOf = (seq, x) => seq.filter((s) => s === x).length;

/** Every way a process can unfold: extend until stop(seq) says it's over. Returns { leaves, root }. */
function grow(alpha, stop, outcome) {
  const leaves = [];
  function build(seq) {
    if (seq.length && stop(seq)) { leaves.push(seq); return { label: seq[seq.length - 1], leaf: outcome(seq), children: [] }; }
    const kids = alpha.map((a) => build([...seq, a]));
    return seq.length ? { label: seq[seq.length - 1], children: kids } : { label: '', children: kids };
  }
  const root = build([]);
  return { leaves, root };
}

/** Scenarios that come up in possibility-tree problems. */
function scenario(big) {
  const kind = pick(big ? ['series', 'twoInRow', 'coins'] : ['series', 'twoInRow', 'coins', 'twoInRow']);
  if (kind === 'series') {
    const k = big ? pick([3, 3, 4]) : 2;
    const g = grow(['A', 'B'], (s) => countOf(s, 'A') === k || countOf(s, 'B') === k, (s) => `${s[s.length - 1]} wins`);
    return { ...g, kind, k, unit: 'game', who: (s) => s[s.length - 1],
      text: `Teams A and B play until one of them has won ${k} games (a best-of-${2 * k - 1} series).` };
  }
  if (kind === 'twoInRow') {
    const t = big ? 4 : 3;
    const stop = (s) => (s.length >= 2 && s[s.length - 1] === s[s.length - 2]) || countOf(s, 'A') === t || countOf(s, 'B') === t;
    const g = grow(['A', 'B'], stop, (s) => `${s[s.length - 1]} wins`);
    return { ...g, kind, t, unit: 'game', who: (s) => s[s.length - 1],
      text: `Teams A and B play each other repeatedly until one wins two games in a row or a total of ${t} games.` };
  }
  const n = big ? 5 : 4;
  const stop = (s) => (s.length >= 2 && s[s.length - 1] === 'H' && s[s.length - 2] === 'H') || s.length === n;
  const g = grow(['H', 'T'], stop, (s) => (s.slice(-2).join('') === 'HH' ? 'HH' : 'stop'));
  return { ...g, kind, n, unit: 'flip', who: (s) => (s.slice(-2).join('') === 'HH' ? 'HH' : 'none'),
    text: `A coin is flipped until two heads come up in a row, or until it has been flipped ${n} times.` };
}

function treeQuestion(sc) {
  const L = sc.leaves;
  const lens = [...new Set(L.map((s) => s.length))].sort((a, b) => a - b);
  const asks = sc.kind === 'coins'
    ? [
      { q: 'In how many different ways can the flipping go (how many outcomes are there)?', a: L.length, e: `Count the leaves of the tree: ${L.length}.` },
      { q: 'In how many of the outcomes does the flipping stop because of two heads in a row?', a: L.filter((s) => sc.who(s) === 'HH').length, e: 'Count the leaves that end in HH.' },
      { q: `In how many outcomes is the coin flipped all ${sc.n} times?`, a: L.filter((s) => s.length === sc.n).length, e: `Count the leaves at depth ${sc.n}.` },
    ]
    : [
      { q: 'In how many different ways can the tournament be played?', a: L.length, e: `Each way is one path from the start to a leaf: ${L.length} leaves.` },
      { q: 'In how many of these ways does team A win?', a: L.filter((s) => sc.who(s) === 'A').length, e: 'Count the leaves where A wins; by symmetry it is half of all of them.' },
      { q: `In how many ways does the tournament last the full ${lens[lens.length - 1]} games?`, a: L.filter((s) => s.length === lens[lens.length - 1]).length, e: `Count the leaves at depth ${lens[lens.length - 1]}.` },
      { q: `In how many ways does it end after exactly ${lens[0]} games?`, a: L.filter((s) => s.length === lens[0]).length, e: `The shortest paths: ${L.filter((s) => s.length === lens[0]).map((s) => s.join('')).join(', ')}.` },
    ];
  return pick(asks);
}
const listPaths = (L) => L.map((s) => s.join('')).join(', ');

function readTree() {
  const sc = scenario(false);
  const a = treeQuestion(sc);
  return num({
    prompt: `${sc.text} The possibility tree is drawn below. ${a.q}`,
    figure: { type: 'tree', root: sc.root },
    answer: a.a,
    explain: `${a.e} All ${sc.leaves.length} outcomes: ${listPaths(sc.leaves)}.`,
  });
}

function buildTree() {
  const sc = scenario(chance(0.6));
  const a = treeQuestion(sc);
  return num({
    prompt: `${sc.text} Draw the possibility tree. ${a.q}`,
    answer: a.a,
    explain: `Branch on each ${sc.unit} and stop a branch as soon as the process ends. ${a.e} The ${sc.leaves.length} outcomes: ${listPaths(sc.leaves)}.`,
  });
}

function treeMultiply() {
  const sets = shuffle([
    ['shirts', int(2, 4)], ['pairs of pants', int(2, 3)], ['pairs of shoes', int(2, 3)],
    ['starters', int(2, 4)], ['mains', int(2, 3)], ['desserts', int(2, 3)],
  ]).slice(0, 3);
  const [x, y, z] = sets;
  const total = x[1] * y[1] * z[1];
  const label = (name, i) => `${name.split(' ').pop()[0].toUpperCase()}${i + 1}`;
  const root = { label: '', children: Array.from({ length: x[1] }, (_, i) => ({ label: label(x[0], i), children: Array.from({ length: y[1] }, (_, j) => ({ label: label(y[0], j), children: Array.from({ length: z[1] }, (_, k) => ({ label: label(z[0], k), children: [] })) })) })) };
  return num({
    prompt: `You choose one of ${x[1]} ${x[0]}, then one of ${y[1]} ${y[0]}, then one of ${z[1]} ${z[0]}. How many different outfits or meals are possible? (The tree is drawn below.)`,
    figure: total <= 24 ? { type: 'tree', root } : undefined,
    answer: total,
    explain: `Every first choice branches into the same ${y[1]} second choices, and each of those into ${z[1]}: $${x[1]} \\cdot ${y[1]} \\cdot ${z[1]} = ${total}$ leaves. When every branch splits the same way, the tree is just the multiplication rule drawn out.`,
  });
}

function treeVsMultiply() {
  return mc({
    prompt: 'Teams A and B play until one wins two in a row or a total of three games. Why can\'t you just use the multiplication rule ($2 \\cdot 2 \\cdot 2 \\cdots$) to count the ways the tournament can go?',
    answer: 'Branches stop at different depths, so each step doesn\'t have the same number of choices.',
    wrong: ['Because the teams are not equally good.', 'Because the multiplication rule only works for letters and digits.', 'You can: it is $2^5 = 32$ ways.'],
    explain: 'The multiplication rule needs the same number of choices at every step for every path. Here some games end the tournament (after two in a row) and some don\'t, so you draw the tree and count leaves: 10 ways.',
  });
}

/* ---------- Problem 15: inclusion-exclusion with three sets ---------- */
function threeSets() {
  // Choose the 8 region sizes, then derive the sheet-style data.
  let r;
  do { r = { a: int(1, 10), b: int(1, 10), c: int(1, 12), ab: int(0, 8), ac: int(0, 9), bc: int(0, 9), abc: int(1, 8), none: int(0, 12) }; }
  while (Object.values(r).reduce((s, x) => s + x, 0) > 90);
  const A = r.a + r.ab + r.ac + r.abc, Bn = r.b + r.ab + r.bc + r.abc, C = r.c + r.ac + r.bc + r.abc;
  const AB = r.ab + r.abc, AC = r.ac + r.abc, BC = r.bc + r.abc;
  const any = A + Bn + C - AB - AC - BC + r.abc;
  const N = any + r.none;
  const sheet = chance(0.2);
  const d = sheet ? { N: 50, A: 21, Bn: 21, C: 31, AB: 9, AC: 14, BC: 15, any: 41, abc: 6, none: 9, a: 4, b: 3, c: 8, ab: 3, ac: 8, bc: 9 } : { N, A, Bn, C, AB, AC, BC, any, ...r };
  const ask = pick(['none', 'abc', 'aOnly', 'exactlyOne', 'exactlyTwo', 'bOnly']);
  const answers = {
    none: [d.none, `$${d.N} - ${d.any} = ${d.none}$ chose none.`],
    abc: [d.abc, `$|A \\cup B \\cup C| = |A| + |B| + |C| - |A \\cap B| - |A \\cap C| - |B \\cap C| + |A \\cap B \\cap C|$, so $${d.any} = ${d.A} + ${d.Bn} + ${d.C} - ${d.AB} - ${d.AC} - ${d.BC} + x$, giving $x = ${d.abc}$.`],
    aOnly: [d.A - d.AB - d.AC + d.abc, `$A$ only $= |A| - |A \\cap B| - |A \\cap C| + |A \\cap B \\cap C| = ${d.A} - ${d.AB} - ${d.AC} + ${d.abc} = ${d.A - d.AB - d.AC + d.abc}$ (the triple overlap was subtracted twice).`],
    bOnly: [d.Bn - d.AB - d.BC + d.abc, `$B$ only $= ${d.Bn} - ${d.AB} - ${d.BC} + ${d.abc} = ${d.Bn - d.AB - d.BC + d.abc}$.`],
    exactlyOne: [(d.A - d.AB - d.AC + d.abc) + (d.Bn - d.AB - d.BC + d.abc) + (d.C - d.AC - d.BC + d.abc), 'Add "A only", "B only" and "C only", each found as $|X| - $ (its two pairwise overlaps) $+$ (the triple).'],
    exactlyTwo: [(d.AB - d.abc) + (d.AC - d.abc) + (d.BC - d.abc), `Each pairwise overlap minus the triple: $(${d.AB} - ${d.abc}) + (${d.AC} - ${d.abc}) + (${d.BC} - ${d.abc})$.`],
  };
  const label = { none: 'choose no course', abc: 'choose all three courses', aOnly: 'choose course $A$ only', bOnly: 'choose course $B$ only', exactlyOne: 'choose exactly one course', exactlyTwo: 'choose exactly two courses' }[ask];
  const needAbc = ask !== 'none' && ask !== 'abc';
  return num({
    prompt: `${d.N} students may choose any of courses $A$, $B$, $C$ (or none). ${d.A} choose $A$, ${d.Bn} choose $B$, ${d.C} choose $C$; ${d.AB} choose $A$ and $B$, ${d.AC} choose $A$ and $C$, ${d.BC} choose $B$ and $C$; and ${d.any} choose at least one. How many ${label}?`,
    answer: answers[ask][0],
    explain: `${needAbc ? `First find the triple overlap: $${d.any} = ${d.A} + ${d.Bn} + ${d.C} - ${d.AB} - ${d.AC} - ${d.BC} + x$, so $x = ${d.abc}$. ` : ''}${answers[ask][1]} Filling in a three-circle Venn diagram from the center outward is the safest method.`,
  });
}

/* ---------- Problem 16: total probability and Bayes ---------- */
function urns() {
  const b1 = int(3, 15), w1 = int(3, 15), b2 = int(3, 15), w2 = int(3, 20);
  const sheet = chance(0.2);
  const [x1, y1, x2, y2] = sheet ? [12, 7, 8, 19] : [b1, w1, b2, w2];
  const p1 = new Frac(x1, x1 + y1), p2 = new Frac(x2, x2 + y2);
  const blue = p1.add(p2).div(2);
  const post = p1.div(2).div(blue);
  const ask = pick(['blue', 'bayes', 'bayes', 'white', 'bayes2']);
  if (ask === 'blue' || ask === 'white') {
    const f = ask === 'blue' ? blue : new Frac(1).sub(blue);
    const wrong = [new Frac(x1 + x2, x1 + y1 + x2 + y2), p1, p2, f.mul(2).sub(new Frac(1, 10))].filter((w) => w.sgn() > 0 && !w.eq(f));
    if (ask === 'white') wrong.push(blue);
    return mc({
      prompt: `Urn 1 has ${x1} blue and ${y1} white balls; urn 2 has ${x2} blue and ${y2} white. An urn is chosen at random (each with probability $\\tfrac12$), then a ball. What is the probability the ball is ${ask}?`,
      answer: probLabel(f), wrong: [...new Set(wrong.map(probLabel))],
      explain: `Total probability: $P(${ask[0].toUpperCase()}) = \\tfrac12\\cdot\\tfrac{${ask === 'blue' ? x1 : y1}}{${x1 + y1}} + \\tfrac12\\cdot\\tfrac{${ask === 'blue' ? x2 : y2}}{${x2 + y2}} = ${f.tex()} \\approx ${pct(f)}$. Pooling all the balls (the first wrong choice) ignores that the urns are equally likely but different sizes.${sheet && ask === 'blue' ? ' Sheet 16(a): 46.4%.' : ''}`,
    });
  }
  const second = ask === 'bayes2';
  const f = second ? new Frac(1).sub(post) : post;
  const wrong = [p1, new Frac(x1, x1 + x2), new Frac(1).sub(f), p1.div(2), new Frac(second ? x2 : x1, x1 + x2 + 1)].filter((w) => !w.eq(f) && w.sgn() > 0);
  return mc({
    prompt: `Urn 1 has ${x1} blue and ${y1} white balls; urn 2 has ${x2} blue and ${y2} white. An urn is chosen at random, then a ball, and the ball is blue. What is the probability it came from urn ${second ? 2 : 1}?`,
    answer: probLabel(f), wrong: [...new Set(wrong.map(probLabel))],
    explain: `Bayes: $$P(U_${second ? 2 : 1} \\mid \\text{blue}) = \\frac{P(\\text{blue} \\mid U_${second ? 2 : 1})P(U_${second ? 2 : 1})}{P(\\text{blue})} = \\frac{\\tfrac12\\cdot\\tfrac{${second ? x2 : x1}}{${second ? x2 + y2 : x1 + y1}}}{${blue.tex()}} = ${f.tex()} \\approx ${pct(f)}.$$${sheet && !second ? ' Sheet 16(b): 68.1%.' : ''}`,
  });
}

function basicProb() {
  const items = [
    () => { const s = int(2, 12); const ways = 6 - Math.abs(s - 7); const f = new Frac(ways, 36); return { q: `Two fair dice are rolled. What is the probability the sum is ${s}?`, f, w: [new Frac(1, 11), new Frac(ways, 12), new Frac(1, 6), new Frac(ways + 1, 36)], e: `${ways} of the 36 equally likely outcomes sum to ${s}.` }; },
    () => { const n = int(3, 6); const f = new Frac(1).sub(new Frac(1, 2 ** n)); return { q: `A fair coin is flipped ${n} times. What is the probability of at least one head?`, f, w: [new Frac(1, 2), new Frac(n, 2 ** n), new Frac(1, 2 ** n), new Frac(n - 1, n)], e: `Complement: $1 - P(\\text{no heads}) = 1 - \\tfrac{1}{2^{${n}}}$.` }; },
    () => { const r = int(2, 6), g = int(2, 6); const f = new Frac(r * (r - 1), (r + g) * (r + g - 1)); return { q: `A bag has ${r} red and ${g} green marbles. Two are drawn without replacement. What is the probability both are red?`, f, w: [new Frac(r * r, (r + g) ** 2), new Frac(r, r + g), new Frac(2 * r, (r + g) * 2 + 1), new Frac(r - 1, r + g)], e: `$\\tfrac{${r}}{${r + g}} \\cdot \\tfrac{${r - 1}}{${r + g - 1}}$: the second draw has one fewer of each.` }; },
  ];
  const it = pick(items)();
  return mc({ prompt: it.q, answer: probLabel(it.f), wrong: [...new Set(it.w.filter((w) => !w.eq(it.f) && w.sgn() > 0).map(probLabel))], explain: it.e });
}

export const multiples = {
  id: 'multiples', title: 'Counting multiples', group: 'Counting & probability', sheet: [13],
  blurb: 'How many multiples of k in a range, and the chance a random one is a multiple.',
  kinds: {
    countMultiples: { label: 'How many multiples', gen: countMultiples },
    probMultiple: { label: 'Probability of a multiple', gen: probMultiple },
    probOrMultiple: { label: 'Divisible by a or b', gen: probOrMultiple },
  },
};
export const multiplication = {
  id: 'multiplication', title: 'Multiplication rule & trees', group: 'Counting & probability', sheet: [14],
  blurb: 'License plates, plus possibility trees for tournaments and coin flips that stop early.',
  kinds: {
    plates: { label: 'License plates', gen: plates },
    multRule: { label: 'Other arrangements', gen: multRule },
    readTree: { label: 'Read a possibility tree', gen: readTree },
    buildTree: { label: 'Draw the tree yourself', gen: buildTree },
    treeMultiply: { label: 'Trees and multiplying', gen: treeMultiply },
    treeVsMultiply: { label: 'When trees beat multiplying', gen: treeVsMultiply },
  },
};
export const inclusion = {
  id: 'inclusion', title: 'Inclusion–exclusion', group: 'Counting & probability', sheet: [15],
  blurb: 'Three overlapping courses: none, all three, only one.',
  kinds: { threeSets: { label: 'Three sets', gen: threeSets } },
};
export const probability = {
  id: 'probability', title: 'Conditional probability', group: 'Counting & probability', sheet: [16],
  blurb: 'Two urns: total probability, then Bayes for "which urn was it?"',
  kinds: {
    urns: { label: 'Two urns', gen: urns },
    basicProb: { label: 'Probability basics', gen: basicProb },
  },
};

