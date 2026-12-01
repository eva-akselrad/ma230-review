// The study order. Add a section: write a module with { id, title, chapter, sheet, blurb, kinds } and list it here.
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
import equivalence from './equivalence.js';

export const SECTIONS = [
  notation, induction, sums, recursion, linear,
  setbuilder, venn, powerset, setproofs,
  functions, infinite, countability, relations, equivalence,
];

export const byId = Object.fromEntries(SECTIONS.map((s) => [s.id, s]));
