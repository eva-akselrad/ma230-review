// Propositional formulas: build, print, evaluate. Shared by the logic, Boolean and argument sections.
import { pick, chance, int } from './rng.js';

export const V = (n) => ({ op: 'var', n });
export const NOT = (a) => ({ op: 'not', a });
export const AND = (a, b) => ({ op: 'and', a, b });
export const OR = (a, b) => ({ op: 'or', a, b });
export const IMP = (a, b) => ({ op: 'imp', a, b });
export const IFF = (a, b) => ({ op: 'iff', a, b });

export function ev(f, env) {
  switch (f.op) {
    case 'var': return env[f.n];
    case 'not': return !ev(f.a, env);
    case 'and': return ev(f.a, env) && ev(f.b, env);
    case 'or': return ev(f.a, env) || ev(f.b, env);
    case 'imp': return !ev(f.a, env) || ev(f.b, env);
    case 'iff': return ev(f.a, env) === ev(f.b, env);
    case 'T': return true;
    case 'F': return false;
    default: throw new Error(f.op);
  }
}

const SYM = { and: '\\wedge', or: '\\vee', imp: '\\to', iff: '\\leftrightarrow' };
/** TeX. Binary subformulas get parentheses unless they are the whole formula. */
export function tex(f, top = true) {
  switch (f.op) {
    case 'var': return f.n;
    case 'T': return '\\mathbf{t}';
    case 'F': return '\\mathbf{c}';
    case 'not': return f.a.op === 'var' || f.a.op === 'not' ? `\\neg ${tex(f.a, false)}` : `\\neg(${tex(f.a, true)})`;
    default: {
      const s = `${tex(f.a, false)} ${SYM[f.op]} ${tex(f.b, false)}`;
      return top ? s : `(${s})`;
    }
  }
}

export function varsOf(f, acc = new Set()) {
  if (f.op === 'var') acc.add(f.n);
  if (f.a) varsOf(f.a, acc);
  if (f.b) varsOf(f.b, acc);
  return acc;
}

/** Rows in textbook order: all true first (1 1 1, 1 1 0, ..., 0 0 0). */
export function rows(names) {
  const n = names.length, out = [];
  for (let i = (1 << n) - 1; i >= 0; i--) {
    const env = {};
    names.forEach((x, k) => { env[x] = !!(i & (1 << (n - 1 - k))); });
    out.push(env);
  }
  return out;
}

/** Truth column as a bit string in textbook row order. */
export const column = (f, names) => rows(names).map((e) => (ev(f, e) ? '1' : '0')).join('');

export function randomFormula(names, depth = 2) {
  if (depth <= 0) return chance(0.25) ? NOT(V(pick(names))) : V(pick(names));
  // (double negations are folded away below)
  const op = pick(['and', 'or', 'imp', 'and', 'or', 'imp', 'iff', 'not']);
  if (op === 'not') { const inner = randomFormula(names, depth - 1); return inner.op === 'not' ? inner.a : NOT(inner); }
  const a = randomFormula(names, depth - 1 - (chance(0.4) ? 1 : 0));
  let b = randomFormula(names, depth - 1 - (chance(0.4) ? 1 : 0));
  if (tex(a) === tex(b)) b = b.op === 'not' ? b.a : NOT(b);
  return { op, a, b };
}

/** A formula that mentions every name and isn't trivially constant. */
export function interesting(names, depth = 2) {
  for (let i = 0; i < 300; i++) {
    const f = randomFormula(names, depth);
    const col = column(f, names);
    if (varsOf(f).size === names.length && /0/.test(col) && /1/.test(col)) return f;
  }
  return IMP(V(names[0]), V(names[1] || names[0]));
}

/** Truth table as a KaTeX array. cols: [{ head, f } | { head, values: [bool] }] */
export function tableTex(names, cols = []) {
  const rs = rows(names);
  const head = [...names, ...cols.map((c) => c.head)].join(' & ');
  const body = rs.map((env, i) => [...names.map((x) => (env[x] ? 1 : 0)), ...cols.map((c) => (c.blank ? '\\square' : c.f ? (ev(c.f, env) ? 1 : 0) : c.values[i] ? 1 : 0))].join(' & ')).join(' \\\\ ');
  return `\\begin{array}{${'c'.repeat(names.length)}|${'c'.repeat(cols.length)}} ${head} \\\\ \\hline ${body} \\end{array}`;
}

/** Sum of products (disjunctive normal form) for a truth column over names. */
export function dnf(values, names) {
  const rs = rows(names);
  const terms = rs.filter((_, i) => values[i]).map((env) => names.map((x) => (env[x] ? x : `\\neg ${x}`)).join(' \\wedge '));
  if (!terms.length) return '\\mathbf{c}';
  return terms.map((t) => (terms.length > 1 ? `(${t})` : t)).join(' \\vee ');
}

export const randInt = int;
