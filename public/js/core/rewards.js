// Points, combo multiplier, clearance levels and achievements. Saved with the rest of the progress.
import { gameState, saveGame, status, overall } from './engine.js';
import { courseById } from '../sections/index.js';

export const RANKS = [
  'Test Subject (Provisional)', 'Test Subject', 'Adequate Specimen', 'Promising Specimen',
  'Statistically Significant', 'Junior Logician', 'Inductive Reasoner', 'Set Theorist (Unlicensed)',
  'Countably Impressive', 'Uncountably Impressive', 'The Proctor\'s Least Disappointing', 'Discrete Structure Personified',
];
/** Credits needed to reach level n (1-based): 0, 100, 300, 600, 1000, ... */
export const levelFloor = (n) => 50 * (n - 1) * n;
export function levelOf(xp) { let n = 1; while (levelFloor(n + 1) <= xp) n++; return n; }
export const rankOf = (level) => RANKS[Math.min(level, RANKS.length) - 1];

export const comboOf = (streak) => Math.min(1 + Math.floor(streak / 3), 5);

export const BADGES = [
  { id: 'first', name: 'First Contact', desc: 'Get your first question right.' },
  { id: 'streak5', name: 'Hot Hands', desc: 'Five in a row.' },
  { id: 'streak10', name: 'Suspiciously Competent', desc: 'Ten in a row.' },
  { id: 'streak20', name: 'The Proctor Is Concerned', desc: 'Twenty in a row.' },
  { id: 'combo5', name: 'Maximum Multiplier', desc: 'Reach a ×5 combo.' },
  { id: 'speed', name: 'Reflexive Relation', desc: 'Get one right in under 4 seconds.' },
  { id: 'speed5', name: 'Transitive Velocity', desc: 'Five fast answers (under 8 seconds) in a row.' },
  { id: 'comeback', name: 'Inductive Step', desc: 'Get one right after missing three in a row.' },
  { id: 'venn5', name: 'Shade Thrower', desc: 'Shade five Venn diagrams correctly.' },
  { id: 'order5', name: 'Proof Assembler', desc: 'Put five proofs in the right order.' },
  { id: 'typed25', name: 'Manual Labor', desc: 'Type 25 correct answers.' },
  { id: 'answered100', name: 'Centurion', desc: 'Answer 100 questions.' },
  { id: 'answered500', name: 'Five Hundred Trials', desc: 'Answer 500 questions. Please drink water.' },
  { id: 'credits1000', name: 'Four Digits', desc: 'Earn 1,000 test credits.' },
  { id: 'credits10000', name: 'Five Digits', desc: 'Earn 10,000 test credits.' },
  { id: 'level5', name: 'Statistically Significant', desc: 'Reach clearance level 5.' },
  { id: 'chamber1', name: 'Chamber Cleared', desc: 'Complete a test chamber.' },
  { id: 'ch5', name: 'Chapter 5 Survivor', desc: 'Complete every Chapter 5 chamber.' },
  { id: 'ch6', name: 'Chapter 6 Survivor', desc: 'Complete every Chapter 6 chamber.' },
  { id: 'all', name: 'Uncountable', desc: 'Complete all fourteen Midterm 2 chambers.' },
  { id: 'logicGroup', name: 'Logically Valid', desc: 'Complete every Logic chamber of the final.' },
  { id: 'countingGroup', name: 'It All Adds Up', desc: 'Complete every Counting & probability chamber of the final.' },
  { id: 'final', name: 'Final Boss', desc: 'Complete all sixteen Final chambers.' },
  { id: 'night', name: 'Night Shift', desc: 'Answer correctly between midnight and 5 a.m.' },
  { id: 'unassisted', name: 'No Assistance Required', desc: 'Answer 30 in a row without asking for help.' },
];
const byId = Object.fromEntries(BADGES.map((b) => [b.id, b]));

/**
 * Score one answer. Returns what changed so the UI can celebrate it.
 * { points, base, combo, speedBonus, xp, levelBefore, levelAfter, newBadges: [badge] }
 */
export function scoreAnswer({ q, ok, gaveUp, ms }) {
  const g = gameState();
  const s = (g.stats ||= {});
  const levelBefore = levelOf(g.xp || 0);
  const st = status(q.section);
  const newBadges = [];
  const award = (id) => { if (!g.badges[id]) { g.badges[id] = Date.now(); newBadges.push(byId[id]); } };

  s.answered = (s.answered || 0) + 1;
  s.noHelpRun = gaveUp ? 0 : (s.noHelpRun || 0) + 1;
  let points = 0, combo = 1, speedBonus = 0, base = 0;

  if (ok) {
    combo = comboOf(st.streak);
    base = 10;
    if (ms < 4000) speedBonus = 10; else if (ms < 8000) speedBonus = 5;
    points = (base + speedBonus) * combo;
    s.fastRun = ms < 8000 ? (s.fastRun || 0) + 1 : 0;
    if (s.wrongRun >= 3) award('comeback');
    s.wrongRun = 0;
    if (q.type === 'venn') s.venn = (s.venn || 0) + 1;
    if (q.type === 'order') s.order = (s.order || 0) + 1;
    if (q.type === 'input') s.typed = (s.typed || 0) + 1;
    s.best = Math.max(s.best || 0, st.streak);

    award('first');
    if (st.streak >= 5) award('streak5');
    if (st.streak >= 10) award('streak10');
    if (st.streak >= 20) award('streak20');
    if (combo >= 5) award('combo5');
    if (ms < 4000) award('speed');
    if (s.fastRun >= 5) award('speed5');
    if (s.venn >= 5) award('venn5');
    if (s.order >= 5) award('order5');
    if (s.typed >= 25) award('typed25');
    const h = new Date().getHours();
    if (h < 5) award('night');
  } else {
    s.wrongRun = (s.wrongRun || 0) + 1;
    s.fastRun = 0;
  }

  g.xp = (g.xp || 0) + points;
  if (s.answered >= 100) award('answered100');
  if (s.answered >= 500) award('answered500');
  if (g.xp >= 1000) award('credits1000');
  if (g.xp >= 10000) award('credits10000');
  if (s.noHelpRun >= 30) award('unassisted');
  const levelAfter = levelOf(g.xp);
  if (levelAfter >= 5) award('level5');

  const allDone = (course, filter = () => true) => courseById[course].sections.filter(filter).every((x) => status(x.id, course).mastered);
  if (['midterm2', 'final'].some((c) => overall(c).done >= 1)) award('chamber1');
  if (allDone('midterm2', (x) => x.group === 'Chapter 5')) award('ch5');
  if (allDone('midterm2', (x) => x.group === 'Chapter 6')) award('ch6');
  if (allDone('midterm2')) award('all');
  if (allDone('final', (x) => x.group === 'Logic')) award('logicGroup');
  if (allDone('final', (x) => x.group === 'Counting & probability')) award('countingGroup');
  if (allDone('final')) award('final');

  saveGame();
  return { points, base, combo, speedBonus, xp: g.xp, levelBefore, levelAfter, newBadges };
}

export function summary() {
  const g = gameState();
  const xp = g.xp || 0;
  const level = levelOf(xp);
  return {
    xp, level, rank: rankOf(level),
    into: xp - levelFloor(level), span: levelFloor(level + 1) - levelFloor(level),
    badges: BADGES.map((b) => ({ ...b, at: g.badges[b.id] || null })),
    best: g.stats?.best || 0,
  };
}
