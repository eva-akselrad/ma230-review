// Final problem 2: from an input/output table to a Boolean expression and a circuit.
import { int, pick, chance, shuffle, sample } from '../../core/rng.js';
import { mc, tf, text, num, $ } from '../../core/q.js';
import { V, NOT, AND, OR, ev, tex, rows, column, tableTex, dnf, randomFormula, varsOf } from '../../core/logic.js';

const NAMES = ['P', 'Q', 'R'];

/** A random output column for three inputs with 2 to 4 ones. */
function randomColumn() {
  const ones = new Set(sample([0, 1, 2, 3, 4, 5, 6, 7], int(2, 4)));
  return Array.from({ length: 8 }, (_, i) => ones.has(i));
}
const SHEET = [true, false, true, false, false, false, false, true];
const colStr = (vals) => vals.map((b) => (b ? '1' : '0')).join('');

function tableToExpr() {
  const vals = chance(0.2) ? SHEET : randomColumn();
  const ans = dnf(vals, NAMES);
  const wrong = [];
  for (let i = 0; i < 40 && wrong.length < 5; i++) {
    const w = [...vals];
    const k = int(0, 7); w[k] = !w[k];
    if (w.some(Boolean)) { const d = dnf(w, NAMES); if (d !== ans && !wrong.includes(d)) wrong.push(d); }
  }
  return mc({
    prompt: `Which Boolean expression has this truth table? $$${tableTex(NAMES, [{ head: 'S', values: vals }])}$$`,
    answer: $(ans), wrong: wrong.map($),
    explain: `Take each row where $S = 1$ and write the AND of the inputs, negating the ones that are 0. Then OR those terms together (a sum of products, or disjunctive normal form):\n$$${ans}$$`,
  });
}

function exprToColumn() {
  const f = chance(0.5)
    ? (() => { const vals = randomColumn(); return { show: dnf(vals, NAMES), col: colStr(vals) }; })()
    : (() => { const g = randomBoolean(2); return { show: tex(g), col: column(g, NAMES) }; })();
  return text({
    prompt: `Write the output column $S$ for $$S = ${f.show}$$ Type 8 bits, rows ordered $PQR = 111, 110, 101, 100, 011, 010, 001, 000$.`,
    answer: f.col, placeholder: '8 bits, like 10100001', answerText: `\`${f.col}\``,
    explain: `$$${tableTex(NAMES, [{ head: 'S', values: [...f.col].map((c) => c === '1') }])}$$ For a sum of products, $S = 1$ exactly on the rows that match one of the terms.`,
  });
}

/** Random and/or/not formula over P, Q, R that uses all three inputs. */
function randomBoolean(depth = 2) {
  for (let i = 0; i < 300; i++) {
    const f = toGates(randomFormula(NAMES, depth));
    const col = column(f, NAMES);
    if (varsOf(f).size === 3 && /0/.test(col) && /1/.test(col)) return f;
  }
  return OR(AND(V('P'), NOT(V('Q'))), V('R'));
}
/** Rewrite → and ↔ into and/or/not so it can be drawn with three gate types. */
function toGates(f) {
  switch (f.op) {
    case 'var': return V(f.n);
    case 'not': return NOT(toGates(f.a));
    case 'and': return AND(toGates(f.a), toGates(f.b));
    case 'or': return OR(toGates(f.a), toGates(f.b));
    case 'imp': return OR(NOT(toGates(f.a)), toGates(f.b));
    case 'iff': return OR(AND(toGates(f.a), toGates(f.b)), AND(NOT(toGates(f.a)), NOT(toGates(f.b))));
    default: return f;
  }
}

function circuitToExpr() {
  const f = randomBoolean(chance(0.5) ? 2 : 3);
  const wrong = [];
  // Distractors: swap one gate type, or drop/add one NOT
  const mutate = (g) => {
    const c = JSON.parse(JSON.stringify(g));
    const nodes = []; (function walk(n) { nodes.push(n); if (n.a) walk(n.a); if (n.b) walk(n.b); })(c);
    const n = pick(nodes);
    if (n.op === 'and') n.op = 'or'; else if (n.op === 'or') n.op = 'and';
    else if (n.op === 'not') Object.assign(n, n.a);
    else { const v = { ...n }; n.op = 'not'; n.a = v; delete n.n; }
    return c;
  };
  for (let i = 0; i < 60 && wrong.length < 4; i++) {
    const w = mutate(f);
    if (column(w, NAMES) !== column(f, NAMES) && !wrong.some((x) => tex(x) === tex(w))) wrong.push(w);
  }
  return mc({
    prompt: 'Which Boolean expression does this circuit compute?',
    figure: { type: 'circuit', f },
    answer: $(`S = ${tex(f)}`), wrong: wrong.map((w) => $(`S = ${tex(w)}`)),
    explain: `Read the circuit from the inputs toward the output: each gate applies its operation to the wires coming in. AND is $\\wedge$, OR is $\\vee$, NOT (the triangle with a bubble) is $\\neg$. The output is $S = ${tex(f)}$.`,
  });
}

function circuitOutput() {
  const f = randomBoolean(chance(0.5) ? 2 : 3);
  const env = { P: chance(0.5), Q: chance(0.5), R: chance(0.5) };
  const v = ev(f, env);
  return tf({
    prompt: `Inputs $P = ${env.P ? 1 : 0}$, $Q = ${env.Q ? 1 : 0}$, $R = ${env.R ? 1 : 0}$. What is the output $S$?`,
    figure: { type: 'circuit', f },
    truth: v, labels: ['1', '0'],
    explain: `The circuit computes $S = ${tex(f)}$. With these inputs that is ${v ? 1 : 0}. Trace one gate at a time, writing the value on each wire.`,
  });
}

function exprToCircuitGates() {
  const vals = chance(0.3) ? SHEET : randomColumn();
  const ones = vals.filter(Boolean).length;
  const kind = pick(['and', 'not']);
  const nots = rows(NAMES).filter((_, i) => vals[i]).reduce((s, env) => s + NAMES.filter((x) => !env[x]).length, 0);
  const answer = kind === 'and' ? ones : kind === 'or' ? 1 : nots;
  return num({
    prompt: `You build a circuit for $$S = ${dnf(vals, NAMES)}$$ straight from the expression, using 3-input AND gates, one OR gate with as many inputs as needed, and one NOT gate for each $\\neg$ written. How many ${kind === 'and' ? 'AND gates' : kind === 'or' ? 'OR gates' : 'NOT gates'} do you need?`,
    answer,
    explain: `One AND gate per product term (${ones}), one OR gate to combine them, and one NOT gate per negated input written (${nots}). This is exactly how you turn the table into a circuit for 2(b).`,
  });
}

function minterm() {
  const env = { P: chance(0.5), Q: chance(0.5), R: chance(0.5) };
  const lit = (x) => (env[x] ? x : `\\neg ${x}`);
  const ans = NAMES.map(lit).join(' \\wedge ');
  const flip = (x) => NAMES.map((y) => (y === x ? (env[y] ? `\\neg ${y}` : y) : lit(y))).join(' \\wedge ');
  return mc({
    prompt: `Which term is 1 **only** on the row $P = ${env.P ? 1 : 0},\\ Q = ${env.Q ? 1 : 0},\\ R = ${env.R ? 1 : 0}$?`,
    answer: $(ans),
    wrong: [flip('P'), flip('Q'), flip('R'), NAMES.map(lit).join(' \\vee ')].map($),
    explain: `Use the variable itself where it is 1 and its negation where it is 0: $${ans}$. An AND of all three is 1 on exactly one row.`,
  });
}

export default {
  id: 'boolean',
  title: 'Boolean expressions & circuits',
  group: 'Logic',
  sheet: [2],
  blurb: 'Truth table → sum of products, and the circuit that computes it.',
  kinds: {
    tableToExpr: { label: 'Table → expression', gen: tableToExpr },
    exprToColumn: { label: 'Expression → table', gen: exprToColumn },
    circuitToExpr: { label: 'Read a circuit', gen: circuitToExpr },
    circuitOutput: { label: 'Trace a circuit', gen: circuitOutput },
    exprToCircuitGates: { label: 'Build the circuit', gen: exprToCircuitGates },
    minterm: { label: 'One-row terms', gen: minterm },
  },
};
