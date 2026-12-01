// Sheet problem 7: Venn diagrams and set operations.
import { int, pick, chance, sample, shuffle } from '../core/rng.js';
import { mc, venn, setInput, num, $ } from '../core/q.js';
import { mask, tex, interestingExpr, randomExpr, v, U, I, D, Cm, fullMask, regions, regionWords, NAMES } from '../core/setexpr.js';

const SHEET = [
  U(v('A'), v('B')), I(v('A'), v('B')), D(v('A'), v('B')), D(U(v('A'), v('B')), v('C')), Cm(v('A')), I(U(v('A'), v('B')), v('B')),
];

function describe(m, n) {
  const rs = regions(n).filter((r) => m & (1 << r));
  return rs.length ? rs.map((r) => regionWords(r, n)).join('; ') : 'nothing';
}

function shade() {
  const fromSheet = chance(0.25);
  const e = fromSheet ? pick(SHEET) : interestingExpr(chance(0.55) ? 3 : 2, int(1, 3));
  const n = Math.max(2, ...[...'ABC'].map((x, i) => (tex(e).includes(x) ? i + 1 : 0)));
  const m = mask(e, n);
  return venn({
    prompt: `Shade the region for $${tex(e)}$. Click regions to shade or unshade them.`,
    sets: n, mask: m,
    explain: `$${tex(e)}$ is everything ${describe(m, n)}.${e.op === 'comp' || tex(e).includes('^c') ? ' The complement includes the area outside all the circles.' : ''}`,
  });
}

function identify() {
  const n = chance(0.5) ? 3 : 2;
  const e = interestingExpr(n, int(1, 2));
  const m = mask(e, n);
  const wrong = [];
  for (let i = 0; i < 300 && wrong.length < 6; i++) {
    const w = interestingExpr(n, int(1, 2));
    if (mask(w, n) !== m && !wrong.some((x) => mask(x, n) === mask(w, n))) wrong.push(w);
  }
  return mc({
    prompt: 'Which set does the shaded region show?',
    figure: { type: 'venn', sets: n, mask: m },
    answer: $(tex(e)),
    wrong: wrong.map((w) => $(tex(w))),
    explain: `The shading covers everything ${describe(m, n)}, which is exactly $${tex(e)}$.`,
  });
}

function concrete() {
  const N = 10;
  const Uv = Array.from({ length: N }, (_, i) => i + 1);
  const n = chance(0.6) ? 3 : 2;
  const sets = NAMES.slice(0, n).map(() => sample(Uv, int(3, 6)).sort((a, b) => a - b));
  const e = chance(0.3) ? pick(SHEET.filter((x) => n === 3 || !tex(x).includes('C'))) : interestingExpr(n, int(1, 2));
  const inSet = (name, x) => sets[NAMES.indexOf(name)].includes(x);
  const evalAt = (ex, x) => {
    switch (ex.op) {
      case 'var': return inSet(ex.name, x);
      case 'cup': return evalAt(ex.a, x) || evalAt(ex.b, x);
      case 'cap': return evalAt(ex.a, x) && evalAt(ex.b, x);
      case 'minus': return evalAt(ex.a, x) && !evalAt(ex.b, x);
      case 'comp': return !evalAt(ex.a, x);
      default: return false;
    }
  };
  const ans = Uv.filter((x) => evalAt(e, x));
  const show = (s) => `\\{${s.join(', ')}\\}`;
  return setInput({
    prompt: `Universal set $U = \\{1, 2, \\dots, ${N}\\}$. $$${sets.map((s, i) => `${NAMES[i]} = ${show(s)}`).join(',\\quad ')}$$ Find $${tex(e)}$.`,
    answer: ans.map(String),
    explain: ans.length ? `$${tex(e)} = ${show(ans)}$. Work from the inside out, one operation at a time.` : `$${tex(e)} = \\varnothing$.`,
  });
}

function cardinality() {
  const a = int(8, 40), b = int(8, 40), both = int(1, Math.min(a, b) - 1);
  const ask = pick(['union', 'onlyA', 'inter']);
  if (ask === 'union') {
    return num({
      prompt: `$|A| = ${a}$, $|B| = ${b}$, and $|A \\cap B| = ${both}$. Find $|A \\cup B|$.`,
      answer: a + b - both,
      explain: `Inclusion–exclusion: $|A \\cup B| = |A| + |B| - |A \\cap B| = ${a} + ${b} - ${both} = ${a + b - both}$. The overlap was counted twice.`,
    });
  }
  if (ask === 'onlyA') {
    return num({
      prompt: `$|A| = ${a}$, $|B| = ${b}$, and $|A \\cap B| = ${both}$. Find $|A - B|$.`,
      answer: a - both,
      explain: `$A - B$ is $A$ without the overlap: $${a} - ${both} = ${a - both}$.`,
    });
  }
  const un = a + b - both;
  return num({
    prompt: `$|A| = ${a}$, $|B| = ${b}$, and $|A \\cup B| = ${un}$. Find $|A \\cap B|$.`,
    answer: both,
    explain: `$|A \\cap B| = |A| + |B| - |A \\cup B| = ${a} + ${b} - ${un} = ${both}$.`,
  });
}

function equivalent() {
  const n = chance(0.5) ? 3 : 2;
  // find an expression and a different-looking one with the same mask
  for (let tries = 0; tries < 400; tries++) {
    const e = interestingExpr(n, 2);
    const m = mask(e, n);
    let same = null;
    for (let j = 0; j < 400; j++) {
      const w = randomExpr(n, int(0, 2));
      if (mask(w, n) === m && tex(w) !== tex(e)) { same = w; break; }
    }
    if (!same) continue;
    const wrong = [];
    for (let j = 0; j < 400 && wrong.length < 5; j++) {
      const w = randomExpr(n, int(0, 2));
      const mw = mask(w, n);
      if (mw !== m && mw !== 0 && !wrong.some((x) => mask(x, n) === mw)) wrong.push(w);
    }
    return mc({
      prompt: `Which set is always equal to $${tex(e)}$?`,
      answer: $(tex(same)),
      wrong: wrong.map((w) => $(tex(w))),
      explain: `Both $${tex(e)}$ and $${tex(same)}$ cover exactly the regions ${describe(m, n)}. Drawing both Venn diagrams is the fastest check.${tex(e) === '(A \\cup B) \\cap B' ? ' (Absorption: $(A \\cup B) \\cap B = B$.)' : ''}`,
    });
  }
  return identify();
}

function regionCount() {
  const e = interestingExpr(3, int(1, 3));
  const m = mask(e, 3);
  const count = regions(3).filter((r) => m & (1 << r)).length;
  return num({
    prompt: `A three-set Venn diagram has 8 regions (counting the outside). How many of them make up $${tex(e)}$?`,
    answer: count,
    explain: `$${tex(e)}$ is ${describe(m, 3)}: ${count} region${count === 1 ? '' : 's'}.`,
  });
}

export default {
  id: 'venn',
  title: 'Venn diagrams',
  chapter: 6,
  sheet: [7],
  blurb: 'Shade ∪, ∩, −, complement on two and three sets; read diagrams back; compute with real sets.',
  kinds: {
    shade: { label: 'Shade the diagram', gen: shade },
    identify: { label: 'Name the shaded set', gen: identify },
    concrete: { label: 'Compute with actual sets', gen: concrete },
    cardinality: { label: 'Inclusion–exclusion', gen: cardinality },
    equivalent: { label: 'Equal expressions', gen: equivalent },
    regionCount: { label: 'Count regions', gen: regionCount },
  },
};
