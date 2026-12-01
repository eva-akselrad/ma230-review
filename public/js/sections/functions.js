// Sheet problem 10: functions between finite sets, arrow diagrams, one-to-one / onto.
import { int, pick, chance, shuffle, sample } from '../core/rng.js';
import { mc, num, setInput, tf, $ } from '../core/q.js';

const XS = ['a', 'b', 'c', 'd', 'e'];
const YS = ['p', 'q', 'r', 's', 't'];
const YS2 = ['e', 'f', 'g', 'h', 'i'];

function makeF(target) {
  // target: 'bij' | 'inj' | 'surj' | 'neither' | 'any'
  for (let i = 0; i < 400; i++) {
    const m = int(3, 5);
    let n = target === 'bij' ? m : target === 'inj' ? int(m + 1, 5) : target === 'surj' ? int(2, m - 1) : int(3, 5);
    if (n > 5 || n < 2) continue;
    const X = XS.slice(0, m);
    const Y = (chance(0.5) ? YS : YS2).slice(0, n);
    let f;
    if (target === 'bij' || target === 'inj') { const img = sample(Y, m); f = Object.fromEntries(X.map((x, k) => [x, img[k]])); }
    else f = Object.fromEntries(X.map((x) => [x, pick(Y)]));
    const p = props(X, Y, f);
    const kind = p.inj && p.surj ? 'bij' : p.inj ? 'inj' : p.surj ? 'surj' : 'neither';
    if (target === 'any' || kind === target) return { X, Y, f, ...p, kind };
  }
  throw new Error('makeF failed');
}

function props(X, Y, f) {
  const imgs = X.map((x) => f[x]);
  const inj = new Set(imgs).size === imgs.length;
  const surj = Y.every((y) => imgs.includes(y));
  return { inj, surj };
}

const fig = (F) => ({ type: 'arrows', X: F.X, Y: F.Y, f: F.f });
const fTex = (F) => F.X.map((x) => `f(${x}) = ${F.f[x]}`).join(',\\ ');
const LABEL = { bij: 'One-to-one and onto (a one-to-one correspondence)', inj: 'One-to-one, not onto', surj: 'Onto, not one-to-one', neither: 'Neither one-to-one nor onto' };

function reason(F) {
  const imgs = F.X.map((x) => F.f[x]);
  const dup = F.Y.find((y) => imgs.filter((z) => z === y).length > 1);
  const miss = F.Y.find((y) => !imgs.includes(y));
  const parts = [];
  if (dup) { const xs = F.X.filter((x) => F.f[x] === dup); parts.push(`not one-to-one: $f(${xs[0]}) = f(${xs[1]}) = ${dup}$`); }
  else parts.push('one-to-one: no two arrows land on the same element');
  if (miss) parts.push(`not onto: nothing maps to $${miss}$`);
  else parts.push('onto: every element of $Y$ gets an arrow');
  return parts.join('; ') + '.';
}

function classify() {
  const F = makeF(pick(['bij', 'inj', 'surj', 'neither']));
  const sheet = chance(0.15);
  const G = sheet ? { X: ['a', 'b', 'c', 'd'], Y: ['e', 'f', 'g'], f: { a: 'f', b: 'g', c: 'e', d: 'f' } } : F;
  if (sheet) Object.assign(G, props(G.X, G.Y, G.f), { kind: 'surj' });
  return mc({
    prompt: `$X = \\{${G.X.join(', ')}\\}$, $Y = \\{${G.Y.join(', ')}\\}$, and $f: X \\to Y$ is shown. Which describes $f$?`,
    figure: fig(G),
    answer: LABEL[G.kind],
    wrong: Object.values(LABEL),
    keepOrder: false,
    explain: `$f$ is ${reason(G)}${sheet ? ' (This is sheet 10(b).)' : ''}`,
  });
}

function bijectionPossible() {
  const m = int(2, 9), n = chance(0.4) ? m : int(2, 9);
  const truth = m === n;
  return tf({
    prompt: `$|X| = ${m}$ and $|Y| = ${n}$. Is it possible to define a one-to-one correspondence $X \\to Y$?`,
    truth, labels: ['Yes', 'No'],
    explain: truth
      ? `Yes: same size, so pair them up in order (first with first, second with second, …).`
      : m > n
        ? `No: with ${m} inputs and only ${n} outputs, two inputs must share an output (pigeonhole), so no function $X \\to Y$ is one-to-one.`
        : `No: ${m} arrows can hit at most ${m} of the ${n} elements of $Y$, so no function is onto.${m === 4 && n === 3 ? '' : ''}`,
  });
}

function preimage() {
  const F = makeF('any');
  const y = pick(F.Y);
  const pre = F.X.filter((x) => F.f[x] === y);
  return setInput({
    prompt: `For the function shown, find the inverse image $f^{-1}(\\{${y}\\}) = \\{x \\in X \\mid f(x) = ${y}\\}$.`,
    figure: fig(F),
    answer: pre,
    placeholder: 'Like {a, c}, or {} if nothing maps there',
    explain: pre.length ? `Follow the arrows backwards from $${y}$: $${pre.map((x) => `f(${x}) = ${y}`).join(',\\ ')}$.` : `No arrow lands on $${y}$, so the inverse image is $\\varnothing$.`,
  });
}

function range() {
  const F = makeF('any');
  const img = F.Y.filter((y) => F.X.some((x) => F.f[x] === y));
  return setInput({
    prompt: `$f: X \\to Y$ is given by $${fTex(F)}$, with $Y = \\{${F.Y.join(', ')}\\}$. What is the range of $f$?`,
    answer: img,
    explain: `The range is the set of outputs actually hit: $\\{${img.join(', ')}\\}$. The co-domain is all of $Y$. $f$ is onto exactly when they are equal.`,
  });
}

function countFunctions() {
  const m = int(2, 5), n = int(2, 6);
  const kind = pick(['all', 'inj', 'inj', 'bij']);
  if (kind === 'all') {
    return num({ prompt: `How many functions are there from a ${m}-element set to a ${n}-element set?`, answer: BigInt(n) ** BigInt(m), explain: `Each of the ${m} inputs independently picks one of ${n} outputs: $${n}^{${m}} = ${n ** m}$.` });
  }
  if (kind === 'bij') {
    const k = int(2, 6); let f = 1; for (let i = 2; i <= k; i++) f *= i;
    return num({ prompt: `How many one-to-one correspondences are there from a ${k}-element set to a ${k}-element set?`, answer: f, explain: `First input: ${k} choices, next: ${k - 1}, …: $${k}! = ${f}$.` });
  }
  let c = 1; for (let i = 0; i < m; i++) c *= n - i;
  return num({
    prompt: `How many **one-to-one** functions are there from a ${m}-element set to a ${n}-element set?`,
    answer: Math.max(c, 0),
    explain: m > n ? `None: ${m} inputs can't go to ${n} outputs without a repeat.` : `First input: ${n} choices; second: ${n - 1}; …: $${Array.from({ length: m }, (_, i) => n - i).join('\\cdot')} = ${c}$.`,
  });
}

function isFunction() {
  const m = int(3, 4), n = int(3, 4);
  const X = XS.slice(0, m), Y = YS.slice(0, n);
  const pairs = X.map((x) => [x, pick(Y)]);
  const flaw = pick(['ok', 'two', 'none']);
  if (flaw === 'two') { const x = pick(X); const y = pick(Y.filter((yy) => !pairs.some(([a, b]) => a === x && b === yy))); pairs.push([x, y]); }
  if (flaw === 'none') { const k = int(0, pairs.length - 1); pairs.splice(k, 1); }
  const relTex = `\\{${pairs.map(([a, b]) => `(${a}, ${b})`).join(', ')}\\}`;
  const xs = new Map(); pairs.forEach(([a]) => xs.set(a, (xs.get(a) || 0) + 1));
  const bad2 = X.find((x) => (xs.get(x) || 0) > 1), bad0 = X.find((x) => !xs.get(x));
  return mc({
    prompt: `$X = \\{${X.join(', ')}\\}$, $Y = \\{${Y.join(', ')}\\}$. Is this relation a function from $X$ to $Y$? $$${relTex}$$`,
    answer: flaw === 'ok' ? 'Yes' : flaw === 'two' ? `No: $${bad2}$ is sent to two different elements` : `No: $${bad0}$ is not sent anywhere`,
    wrong: ['Yes', `No: $${pick(Y)}$ has no arrow pointing to it`, `No: two elements of $X$ go to the same element`, `No: $${X[0]}$ is sent to two different elements`, `No: $${X[X.length - 1]}$ is not sent anywhere`],
    explain: 'A function sends **every** element of the domain to **exactly one** element of the co-domain. Elements of $Y$ with no arrow, or shared arrows, are fine; that only affects onto / one-to-one.',
  });
}

function inverse() {
  const F = makeF('bij');
  const y = pick(F.Y);
  const x = F.X.find((k) => F.f[k] === y);
  return mc({
    prompt: `$f$ is a one-to-one correspondence: $${fTex(F)}$. What is $f^{-1}(${y})$?`,
    answer: $(x),
    wrong: F.X.filter((k) => k !== x).map($),
    explain: `$f^{-1}$ reverses the arrows: $f(${x}) = ${y}$, so $f^{-1}(${y}) = ${x}$.`,
  });
}

export default {
  id: 'functions',
  title: 'Functions on finite sets',
  chapter: 6,
  sheet: [10],
  blurb: 'Arrow diagrams, one-to-one, onto, correspondences, inverse images, counting functions.',
  kinds: {
    classify: { label: 'One-to-one? Onto?', gen: classify },
    bijectionPossible: { label: 'Can a correspondence exist?', gen: bijectionPossible },
    preimage: { label: 'Inverse images', gen: preimage },
    range: { label: 'Range vs co-domain', gen: range },
    countFunctions: { label: 'Counting functions', gen: countFunctions },
    isFunction: { label: 'Is it a function?', gen: isFunction },
    inverse: { label: 'Inverse function', gen: inverse },
  },
};
