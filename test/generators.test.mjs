// Runs every question generator many times and checks the questions are well-formed and self-consistent.
// node test/generators.test.mjs [runsPerKind]
import { COURSES } from '../public/js/sections/index.js';
const SECTIONS = COURSES.flatMap((c) => c.sections.map((s) => ({ ...s, id: `${c.id}/${s.id}` })));
import { md } from '../public/js/core/math.js';

const RUNS = Number(process.argv[2] || 300);
let failures = 0, total = 0;
const fail = (where, msg, q) => {
  failures++;
  if (failures <= 40) console.error(`FAIL ${where}: ${msg}`, q ? JSON.stringify(q, (k, v) => (typeof v === 'bigint' ? `${v}n` : typeof v === 'function' ? undefined : v)).slice(0, 600) : '');
};

for (const sec of SECTIONS) {
  for (const [kind, { gen }] of Object.entries(sec.kinds)) {
    const where = `${sec.id}.${kind}`;
    for (let i = 0; i < RUNS; i++) {
      total++;
      let q;
      try { q = gen(); } catch (e) { fail(where, `threw ${e.stack.split('\n').slice(0, 3).join(' | ')}`); continue; }
      if (!q || !q.type || !q.prompt) { fail(where, 'missing type/prompt', q); continue; }
      if (!q.explain) fail(where, 'missing explanation', q);
      const texts = [q.prompt, q.explain, ...(q.choices || []), ...(q.steps || [])];
      for (const t of texts) {
        if (/undefined|NaN|\[object/.test(String(t))) fail(where, `bad text: ${String(t).slice(0, 160)}`, q);
        const html = md(String(t));
        if (html.includes('katex-error')) fail(where, `KaTeX error in: ${String(t).slice(0, 200)}`, null);
      }
      if (q.type === 'choice') {
        if (q.choices.length < 2) fail(where, 'fewer than 2 choices', q);
        if (new Set(q.choices).size !== q.choices.length) fail(where, 'duplicate choices', q);
        if (!(q.answer >= 0 && q.answer < q.choices.length)) fail(where, 'answer index out of range', q);
      } else if (q.type === 'multi') {
        if (new Set(q.choices).size !== q.choices.length) fail(where, 'duplicate choices', q);
      } else if (q.type === 'input') {
        // The displayed answer must be accepted by the checker, where we can derive the raw input.
        if (typeof q.check !== 'function') fail(where, 'no check()', q);
        else if (!q.check(q.raw).ok) fail(where, `own answer rejected: ${q.raw}`, q);
        else if (q.mode === 'number' && q.check(String(BigInt(q.raw) + 1n)).ok) fail(where, 'checker accepts anything', q);
        // Everything typed must be plain: digits, letters, spaces, commas, minus. Numbers at most 6 digits.
        if (!/^[0-9a-z ,-]+$/i.test(q.raw)) fail(where, `answer needs special characters: ${q.raw}`, q);
        if (q.mode !== 'text' && (q.raw.match(/\d+/g) || []).some((d) => d.length > 6)) fail(where, `answer too long to type: ${q.raw}`, q);
        if (/expression|\^/.test(q.placeholder || '') || /type an expression/i.test(q.prompt)) fail(where, 'prompt asks for an expression', q);
      } else if (q.type === 'venn') {
        if (!(q.answer > 0)) fail(where, 'empty venn answer', q);
      } else if (q.type === 'order') {
        if (q.steps.length < 3) fail(where, 'too few steps', q);
      } else fail(where, `unknown type ${q.type}`, q);
    }
  }
}

console.log(`${total} questions generated across ${SECTIONS.length} sections, ${SECTIONS.reduce((n, s) => n + Object.keys(s.kinds).length, 0)} question types. ${failures} failures.`);
process.exit(failures ? 1 : 0);
