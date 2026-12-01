// Sheet problem 3 + the class formulas: evaluate sums with closed forms.
//   1 + 2 + ... + n = n(n+1)/2
//   1 + r + ... + r^n = (r^(n+1) - 1)/(r - 1)
//   2 + 4 + ... + 2n = n^2 + n
import { int, pick, chance } from '../core/rng.js';
import { Frac } from '../core/frac.js';
import { mc, num, $ } from '../core/q.js';

const R = String.raw;
const big = (x) => BigInt(x);

function gauss() {
  const variant = pick(['plain', 'from', 'multiple']);
  if (variant === 'plain') {
    const n = int(20, 400);
    return num({
      prompt: `Use $\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}$ to evaluate $$1 + 2 + 3 + \\cdots + ${n}$$`,
      answer: (n * (n + 1)) / 2,
      explain: `$n = ${n}$: $\\frac{${n}\\cdot ${n + 1}}{2} = ${(n * (n + 1)) / 2}$.`,
    });
  }
  if (variant === 'from') {
    const a = int(5, 60), b = a + int(20, 200);
    const ans = (b * (b + 1)) / 2 - ((a - 1) * a) / 2;
    return num({
      prompt: `Evaluate $$${a} + ${a + 1} + ${a + 2} + \\cdots + ${b}$$`,
      answer: ans,
      explain: `Take the whole sum from 1 and subtract the part you don't want:\n$$\\sum_{i=1}^{${b}} i - \\sum_{i=1}^{${a - 1}} i = \\frac{${b}\\cdot${b + 1}}{2} - \\frac{${a - 1}\\cdot${a}}{2} = ${(b * (b + 1)) / 2} - ${((a - 1) * a) / 2} = ${ans}$$`,
    });
  }
  const c = int(3, 9), m = int(10, 80);
  return num({
    prompt: `Evaluate $$${c} + ${2 * c} + ${3 * c} + \\cdots + ${c * m}$$`,
    answer: (c * m * (m + 1)) / 2,
    explain: `Factor out ${c}: $${c}(1 + 2 + \\cdots + ${m}) = ${c}\\cdot\\frac{${m}\\cdot ${m + 1}}{2} = ${(c * m * (m + 1)) / 2}$.`,
  });
}

function evens() {
  const variant = pick(['plain', 'from', 'scaled', 'sheet']);
  if (variant === 'plain') {
    const n = int(10, 150);
    return num({
      prompt: `Use $2 + 4 + 6 + \\cdots + 2n = n^2 + n$ to evaluate $$2 + 4 + 6 + \\cdots + ${2 * n}$$`,
      answer: n * n + n,
      explain: `The last term is $2n = ${2 * n}$, so $n = ${n}$: $${n}^2 + ${n} = ${n * n + n}$.`,
    });
  }
  if (variant === 'from' || variant === 'sheet') {
    const a = variant === 'sheet' ? 2 : int(2, 15); // start at 2a
    const b = variant === 'sheet' ? pick([50, 100, 150]) : a + int(10, 120);
    const ans = b * b + b - ((a - 1) * (a - 1) + (a - 1));
    return num({
      prompt: `Evaluate $$${2 * a} + ${2 * a + 2} + ${2 * a + 4} + \\cdots + ${2 * b}$$`,
      answer: ans,
      explain: `This is $2 + 4 + \\cdots + ${2 * b}$ minus the missing start $2 + \\cdots + ${2 * (a - 1)}$:\n$$(${b}^2 + ${b}) - (${a - 1}^2 + ${a - 1}) = ${b * b + b} - ${(a - 1) * (a - 1) + (a - 1)} = ${ans}$$${a === 2 ? `\n\n(This is the sheet's answer form for 3(a): $${b}^2 + ${b} - 2$.)` : ''}`,
    });
  }
  const m = int(10, 60);
  return num({
    prompt: `Evaluate $$4 + 8 + 12 + \\cdots + ${4 * m}$$`,
    answer: 2 * (m * m + m),
    explain: `Factor out 2: $2(2 + 4 + \\cdots + ${2 * m}) = 2(${m}^2 + ${m}) = ${2 * (m * m + m)}$.\n\nCareful: the sheet prints 3(a) as $4 + 8 + 12 + \\cdots + 200$, which works out to $2(50^2 + 50) = 5100$. The listed answer $100^2 + 100 - 2$ is the sum $4 + 6 + 8 + \\cdots + 200$. Ask which one was meant.`,
  });
}

function powersOfTwo() {
  const a = pick([0, 0, 1, 1, 2, 3]);
  const b = int(Math.max(a + 4, 8), 40);
  const ans = (1n << big(b + 1)) - (1n << big(a));
  const first = a === 0 ? '1' : a === 1 ? '2' : `2^{${a}}`;
  const second = a === 0 ? '2' : `2^{${a + 1}}`;
  const P = (e) => 1n << big(e);
  const form = (e, k) => [`2^{${e}} - ${k}`, P(e) - big(k)];
  return num({
    prompt: `Use $1 + 2 + 2^2 + \\cdots + 2^n = 2^{n+1} - 1$ to evaluate $$${first} + ${second} + \\cdots + 2^{${b}}$$`,
    answer: ans,
    answerText: `$2^{${b + 1}} - ${2 ** a}$`,
    wrong: [form(b + 1, a === 0 ? 2 : 1), form(b, 2 ** a), form(b + 2, 2 ** a), form(b + 1, 2 ** (a + 1)), form(b, 1)],
    explain: a === 0
      ? `$n = ${b}$, so the sum is $2^{${b + 1}} - 1$.`
      : `Start from the full sum $1 + 2 + \\cdots + 2^{${b}} = 2^{${b + 1}} - 1$ and subtract the missing terms $1 + \\cdots + 2^{${a - 1}} = 2^{${a}} - 1$:\n$$(2^{${b + 1}} - 1) - (2^{${a}} - 1) = 2^{${b + 1}} - ${2 ** a}$$`,
  });
}

function geometric() {
  const r = pick([3, 3, 4, 5, 10, 2]);
  const n = int(4, 12);
  const ans = (big(r) ** big(n + 1) - 1n) / big(r - 1);
  return num({
    prompt: `Use $\\sum_{i=0}^{n} r^i = \\frac{r^{n+1} - 1}{r - 1}$ to evaluate $$1 + ${r} + ${r}^2 + \\cdots + ${r}^{${n}}$$`,
    answer: ans,
    answerText: r === 2 ? `$2^{${n + 1}} - 1$` : `$\\frac{${r}^{${n + 1}} - 1}{${r - 1}}$`,
    wrong: (() => {
      const R2 = big(r), D = big(r - 1);
      const g = (e, sub, den) => [den === 1n ? `${r}^{${e}} - ${sub}` : `\\frac{${r}^{${e}} - ${sub}}{${den}}`, new Frac(R2 ** big(e) - big(sub), den)];
      return [g(n, 1, D), g(n + 2, 1, D), g(n + 1, 1, R2), g(n + 1, 1, 1n), g(n + 1, r, D)];
    })(),
    explain: `Here $r = ${r}$ and the last exponent is $n = ${n}$, so $$\\frac{${r}^{${n + 1}} - 1}{${r} - 1} = \\frac{${big(r) ** big(n + 1)} - 1}{${r - 1}} = ${ans}$$ Note the exponent on top is one **more** than the last exponent in the sum.`,
  });
}

function geometricShifted() {
  const r = pick([2, 3, 5]);
  const c = int(2, 6);
  const a = int(1, 3), b = a + int(3, 8);
  // c*r^a + ... + c*r^b = c*(r^(b+1) - r^a)/(r-1)
  const ans = new Frac(big(c) * (big(r) ** big(b + 1) - big(r) ** big(a)), r - 1);
  const R2 = big(r);
  const f = (k, hi, lo) => [`${k === 1 ? '' : `${k}\\cdot`}\\frac{${r}^{${hi}} - ${lo === 0 ? 1 : `${r}^{${lo}}`}}{${r - 1}}`, new Frac(big(k) * (R2 ** big(hi) - R2 ** big(lo)), r - 1)];
  return num({
    prompt: `Evaluate $$\\sum_{i=${a}}^{${b}} ${c}\\cdot ${r}^{i}$$`,
    answer: ans,
    answerText: `$${f(c, b + 1, a)[0]}$`,
    wrong: [f(c, b, a), f(c, b + 1, a - 1), f(c, b + 1, 0), f(1, b + 1, a), f(c, b + 2, a)],
    explain: `Pull out ${c} and the missing start: $${c}\\left(\\sum_{i=0}^{${b}} ${r}^i - \\sum_{i=0}^{${a - 1}} ${r}^i\\right) = ${c}\\cdot\\frac{${r}^{${b + 1}} - ${r}^{${a}}}{${r - 1}} = ${ans.tex()}$`,
  });
}

function chooseFormula() {
  const r = pick([2, 3]);
  const m = pick(['n', 'm', 'k']);
  const start = pick([0, 1]);
  const lhs = start === 0 ? R`1 + ${r} + ${r}^2 + \cdots + ${r}^{${m}}` : R`${r} + ${r}^2 + \cdots + ${r}^{${m}}`;
  const ans = r === 2
    ? (start === 0 ? R`2^{${m}+1} - 1` : R`2^{${m}+1} - 2`)
    : (start === 0 ? R`\frac{3^{${m}+1} - 1}{2}` : R`\frac{3^{${m}+1} - 3}{2}`);
  const wrong = r === 2
    ? [R`2^{${m}+1} - 1`, R`2^{${m}+1} - 2`, R`2^{${m}} - 1`, R`2^{${m}+2} - 2`, R`2^{${m}} - 2`]
    : [R`\frac{3^{${m}+1} - 1}{2}`, R`\frac{3^{${m}+1} - 3}{2}`, R`\frac{3^{${m}} - 1}{2}`, R`\frac{3^{${m}+1} - 1}{3}`];
  return mc({
    prompt: `Which expression equals $$${lhs}?$$`,
    answer: $(ans), wrong: wrong.map($),
    explain: `Geometric formula with $r = ${r}$: $1 + ${r} + \\cdots + ${r}^{${m}} = \\frac{${r}^{${m}+1} - 1}{${r} - 1}$.${start ? ` This sum starts at $${r}$, so subtract the missing $1$: that gives ${r === 2 ? `$2^{${m}+1} - 2$` : `$\\frac{3^{${m}+1} - 1}{2} - 1 = \\frac{3^{${m}+1} - 3}{2}$`}.` : ''}`,
  });
}

function arithmetic() {
  const a = int(1, 20), d = int(2, 9), count = int(10, 60);
  const L = a + (count - 1) * d;
  const ans = (count * (a + L)) / 2;
  if (chance(0.4)) {
    return num({
      prompt: `How many terms are in $$${a} + ${a + d} + ${a + 2 * d} + \\cdots + ${L}?$$`,
      answer: count,
      explain: `Terms go up by ${d}. Number of terms $= \\frac{\\text{last} - \\text{first}}{\\text{step}} + 1 = \\frac{${L} - ${a}}{${d}} + 1 = ${count}$.`,
    });
  }
  return num({
    prompt: `Evaluate $$${a} + ${a + d} + ${a + 2 * d} + \\cdots + ${L}$$`,
    answer: ans,
    explain: `Write term $i$ as $${a} + ${d}i$ for $i = 0, \\dots, ${count - 1}$:\n$$\\sum_{i=0}^{${count - 1}} (${a} + ${d}i) = ${a}\\cdot ${count} + ${d}\\cdot\\frac{${count - 1}\\cdot ${count}}{2} = ${ans}$$ (Shortcut: number of terms × average of first and last $= ${count}\\cdot\\frac{${a} + ${L}}{2}$.)`,
  });
}

function odds() {
  const m = int(10, 120);
  return num({
    prompt: `Evaluate $$1 + 3 + 5 + \\cdots + ${2 * m - 1}$$`,
    answer: m * m,
    explain: `The sum of the first $m$ odd numbers is $m^2$. The last term $2m - 1 = ${2 * m - 1}$ gives $m = ${m}$, so the sum is $${m * m}$. (Or: $\\sum_{i=1}^{${m}}(2i - 1) = 2\\cdot\\frac{${m}\\cdot${m + 1}}{2} - ${m}$.)`,
  });
}

function sigmaWithFormula() {
  const v = pick(['i', 'k']);
  const a = int(1, 4), b = int(1, 9), n = int(10, 50);
  // sum_{i=1}^{n} (a i + b) = a n(n+1)/2 + b n
  const ans = (a * n * (n + 1)) / 2 + b * n;
  return num({
    prompt: `Evaluate $$\\sum_{${v}=1}^{${n}} (${a === 1 ? '' : a}${v} + ${b})$$`,
    answer: ans,
    explain: `Split the sum: $${a === 1 ? '' : a}\\sum ${v} + \\sum ${b} = ${a === 1 ? '' : `${a}\\cdot`}\\frac{${n}\\cdot ${n + 1}}{2} + ${b}\\cdot ${n} = ${ans}$. (A constant added ${n} times is ${b}·${n}.)`,
  });
}

export default {
  id: 'sums',
  title: 'Sums by formula',
  chapter: 5,
  sheet: [3],
  blurb: 'Gauss sum, geometric sum, sum of evens; subtracting the part you don\'t want.',
  kinds: {
    gauss: { label: '1 + 2 + ⋯ + n', gen: gauss },
    evens: { label: '2 + 4 + ⋯ + 2n', gen: evens },
    powersOfTwo: { label: 'Powers of 2', gen: powersOfTwo },
    geometric: { label: 'Geometric sum, any r', gen: geometric },
    geometricShifted: { label: 'Geometric, shifted start', gen: geometricShifted },
    chooseFormula: { label: 'Pick the closed form', gen: chooseFormula },
    arithmetic: { label: 'Arithmetic sums', gen: arithmetic },
    odds: { label: 'Odd numbers', gen: odds },
    sigmaWithFormula: { label: 'Σ of a linear term', gen: sigmaWithFormula },
  },
};
