// Question builders. Every generator returns one of these plain objects;
// the quiz view knows how to draw and check each `type`.
import { shuffle } from './rng.js';
import { Frac, evaluate } from './frac.js';

const uniq = (arr) => [...new Set(arr.map(String))];

/**
 * Multiple choice. `answer` is the correct option; `wrong` are distractors
 * (duplicates of the answer or each other are dropped). Options are md strings.
 */
export function mc({ prompt, answer, wrong, explain, figure, n = 4, keepOrder = false }) {
  const a = String(answer);
  const w = uniq(wrong).filter((x) => x !== a).slice(0, n - 1);
  if (!w.length) throw new Error('mc needs at least one distinct distractor');
  const choices = keepOrder ? [a, ...w] : shuffle([a, ...w]);
  return { type: 'choice', prompt, figure, choices, answer: choices.indexOf(a), explain, answerText: a };
}

/** True / false, always in that order. */
export function tf({ prompt, truth, explain, figure, labels = ['True', 'False'] }) {
  return { type: 'choice', prompt, figure, choices: labels, answer: truth ? 0 : 1, explain, answerText: truth ? labels[0] : labels[1] };
}

/** Select all that apply. options: [{ text, ok }]. Order is kept when keepOrder. */
export function multi({ prompt, options, explain, figure, keepOrder = false }) {
  const opts = keepOrder ? options : shuffle(options);
  return {
    type: 'multi', prompt, figure, explain,
    choices: opts.map((o) => o.text),
    answer: opts.map((o, i) => (o.ok ? i : -1)).filter((i) => i >= 0),
    answerText: opts.filter((o) => o.ok).map((o) => o.text).join(', ') || 'None of them',
  };
}

const toFrac = (x) => (x instanceof Frac ? x : typeof x === 'string' ? evaluate(x) : new Frac(BigInt(x)));

// Typed answers must be plain whole numbers a phone keyboard can enter: no ^, /, or huge digit strings.
const MAX_TYPED = 10n ** 6n;
const typeable = (t) => t.isInt() && (t.n < 0n ? -t.n : t.n) < MAX_TYPED;

/** Plausible wrong values near a number, for when it has to become multiple choice. */
function nearMisses(t) {
  const out = [];
  if (!t.isInt()) {
    const { n, d } = t;
    out.push(new Frac(n, d + 1n), new Frac(n + 1n, d), new Frac(n * 2n, d), new Frac(n, d * 2n));
    if (d > 2n) out.push(new Frac(n, d - 1n));
  } else {
    out.push(t.add(1), t.sub(1), t.mul(2), t.add(t.div(10).n || 1n), t.sub(2));
  }
  return out;
}

/**
 * A number. Small integers are typed; anything else (fractions, powers, 7+ digits) becomes
 * multiple choice. `wrong` may give [tex, value] distractors in the same notation as `answerText`.
 */
export function num({ prompt, answer, explain, figure, answerText, placeholder, wrong }) {
  const target = toFrac(answer);
  if (!typeable(target)) {
    let label, others;
    if (wrong?.length) {
      label = answerText ?? `$${target.tex()}$`;
      others = wrong.filter(([, v]) => !toFrac(v).eq(target)).map(([t]) => `$${t}$`);
    } else {
      label = `$${target.tex()}$`;
      others = nearMisses(target).filter((v) => !v.eq(target)).map((v) => `$${v.tex()}$`);
    }
    return mc({ prompt, answer: label, wrong: others, explain, figure });
  }
  return {
    type: 'input', mode: 'number', prompt, figure, explain, raw: target.toString(),
    placeholder: placeholder ?? 'Type a whole number',
    answerText: answerText ?? `$${target.tex()}$`,
    check(raw) {
      const s = String(raw).replace(/[\s,]/g, '').replace(/[−–]/g, '-');
      if (!/^-?\d+$/.test(s)) {
        // Still accept an expression from someone who types one, but ask for plain digits otherwise.
        try { return { ok: evaluate(raw).eq(target) }; } catch { return { error: 'Digits only, please. A minus sign is allowed.' }; }
      }
      return { ok: BigInt(s) === target.n };
    },
  };
}

/** A comma-separated list of numbers. */
export function list({ prompt, answer, ordered = true, explain, figure, answerText, placeholder }) {
  const target = answer.map(toFrac);
  return {
    type: 'input', mode: 'list', prompt, figure, explain, raw: target.map(String).join(', '),
    placeholder: placeholder ?? 'Numbers separated by commas or spaces',
    answerText: answerText ?? `$${target.map((t) => t.tex()).join(',\\ ')}$`,
    check(raw) {
      // Commas or spaces both separate values; "- 3" style spacing is folded back onto the number.
      const parts = String(raw).replace(/[−–]/g, '-').replace(/-\s+/g, '-').split(/[,;\s]+/).map((p) => p.trim()).filter(Boolean);
      let got;
      try { got = parts.map(evaluate); } catch (e) { return { error: `Couldn't read that: ${e.message}` }; }
      if (got.length !== target.length) return { ok: false, note: `Expected ${target.length} values, got ${got.length}.` };
      if (ordered) return { ok: got.every((g, i) => g.eq(target[i])) };
      const left = [...target];
      for (const g of got) { const k = left.findIndex((t) => t.eq(g)); if (k < 0) return { ok: false }; left.splice(k, 1); }
      return { ok: true };
    },
  };
}

/** A finite set of numbers or names. Accepts {1, 2}, 1 2, ∅, {}, "empty". */
export function setInput({ prompt, answer, explain, figure, answerText, placeholder }) {
  const norm = (t) => String(t).trim().toLowerCase();
  const target = new Set(answer.map(norm));
  return {
    type: 'input', mode: 'set', prompt, figure, explain, raw: answer.length ? answer.join(' ') : 'none',
    placeholder: placeholder ?? 'Like 1 4 7, or none for the empty set',
    answerText: answerText ?? (answer.length ? `$\\{${answer.join(', ')}\\}$` : '$\\varnothing$'),
    check(raw) {
      const s = String(raw).trim();
      const empty = /^(\{\s*\}|∅|ø|empty|none|\\varnothing|\\emptyset)$/i.test(s);
      const got = empty ? [] : s.replace(/[{}]/g, '').split(/[\s,;]+/).map(norm).filter(Boolean);
      const g = new Set(got);
      return { ok: g.size === target.size && [...g].every((x) => target.has(x)) };
    },
  };
}

/** Free text compared after removing spaces (bit strings, short words). */
export function text({ prompt, answer, explain, figure, placeholder, answerText }) {
  const norm = (s) => String(s).replace(/\s+/g, '').toLowerCase();
  const targets = (Array.isArray(answer) ? answer : [answer]).map(norm);
  return {
    type: 'input', mode: 'text', prompt, figure, explain, placeholder: placeholder ?? '', raw: targets[0],
    answerText: answerText ?? `\`${Array.isArray(answer) ? answer[0] : answer}\``,
    check: (raw) => ({ ok: targets.includes(norm(raw)) }),
  };
}

/** Shade regions of a Venn diagram. mask bit r set = region r shaded, where region r has bit 0 = in A, bit 1 = in B, bit 2 = in C. */
export function venn({ prompt, sets, mask, explain }) {
  return { type: 'venn', prompt, sets, answer: mask, explain, answerText: 'See the shaded diagram.' };
}

/** Put steps in order. `steps` is the correct order. */
export function order({ prompt, steps, explain }) {
  let shown = shuffle(steps.map((s, i) => ({ s, i })));
  if (shown.every((x, k) => x.i === k)) shown = [...shown.slice(1), shown[0]];
  return {
    type: 'order', prompt, explain, steps: shown.map((x) => x.s), correct: shown.map((x) => x.i),
    answerSteps: steps,
  };
}

/** Coefficient in front of a term: 1 -> '', -1 -> '-', 3 -> '3'. */
export const coef = (c) => (c === 1 ? '' : c === -1 ? '-' : `${c}`);
/** Signed constant for "x + c": 3 -> '+ 3', -2 -> '- 2', 0 -> ''. */
export const plus = (c) => (c === 0 ? '' : c > 0 ? `+ ${c}` : `- ${-c}`);
/** Signed term, e.g. plusTerm(-3, 'x') -> '- 3x'. */
export const plusTerm = (c, t) => (c === 0 ? '' : `${c > 0 ? '+' : '-'} ${Math.abs(c) === 1 && t ? '' : Math.abs(c)}${t}`);
/** Wrap in $...$. */
export const $ = (t) => `$${t}$`;
