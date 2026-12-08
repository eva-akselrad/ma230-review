// Courses and their study order. Add a section: write a module with
// { id, title, group, sheet, blurb, kinds } and list it in a course below.
import notation from './notation.js';
import induction from './induction.js';
import sums from './sums.js';
import recursion from './recursion.js';
import linear from './linear.js';
import setbuilder from './setbuilder.js';
import venn from './venn.js';
import powerset from './powerset.js';
import setproofs from './setproofs.js';
import functions from './functions.js';
import infinite from './infinite.js';
import countability from './countability.js';
import relations from './relations.js';
import equivalence, { final4Kinds } from './equivalence.js';

import logic from './final/logic.js';
import boolean from './final/boolean.js';
import quantifiers from './final/quantifiers.js';
import argumentsSection from './final/arguments.js';
import { divisibility, divmod, rational } from './final/numbers.js';
import { sequences, finalInduction } from './final/sequences.js';
import intervals from './final/intervals.js';
import { multiples, multiplication, inclusion, probability } from './final/counting.js';

/** Reuse a section in another course with that course's labels. */
const reuse = (s, meta) => ({ ...s, ...meta, kinds: { ...s.kinds, ...(meta.kinds || {}) } });

const MIDTERM = [
  notation, induction, sums, recursion, linear,
  setbuilder, venn, powerset, setproofs,
  functions, infinite, countability, relations, equivalence,
].map((s) => ({ ...s, group: s.group || `Chapter ${s.chapter}` }));

const FINAL = [
  logic, boolean, quantifiers, argumentsSection,
  divisibility, divmod, rational,
  sequences, finalInduction,
  intervals,
  reuse(infinite, { title: 'One-to-one & onto', group: 'Sets & functions', sheet: [11], blurb: 'f(n) = 4n − 5 on ℤ, g(x) = 4x − 5 on ℝ, h(x) = √x on ℝ⁺: one-to-one? onto? Prove it.' }),
  reuse(equivalence, { group: 'Sets & functions', sheet: [12], blurb: 'Strings in {0,1,2}⁴ grouped by digit sum: nine classes.', kinds: final4Kinds }),
  multiples, multiplication, inclusion, probability,
];

const course = (id, meta, list) => ({ id, ...meta, sections: list, byId: Object.fromEntries(list.map((s) => [s.id, s])) });

export const COURSES = [
  course('final', { title: 'Final exam', short: 'Final', subtitle: 'All semester', sheetUrl: '/final-sheet' }, FINAL),
  course('midterm2', { title: 'Midterm 2', short: 'Midterm 2', subtitle: 'Chapters 5–6', sheetUrl: '/sheet' }, MIDTERM),
];
export const courseById = Object.fromEntries(COURSES.map((c) => [c.id, c]));
export const DEFAULT_COURSE = 'final';

// Back-compat for code that only knows one course.
export const SECTIONS = courseById.midterm2.sections;
export const byId = courseById.midterm2.byId;
