// Progress, mastery, and choosing the next question. Everything lives in localStorage.
import { SECTIONS, byId } from '../sections/index.js';
import { weighted, pick, chance } from './rng.js';

const KEY = 'ma230-review:v1';

// A section is mastered when ALL of these hold:
export const RULES = {
  minAnswered: 12,      // answered at least this many in the section
  window: 10,           // of the last 10 answers...
  windowRight: 9,       // ...at least 9 right
  streak: 5,            // the last 5 in a row right
  coverAll: true,       // every question type answered right at least once
};
const REVIEW_CHANCE = 0.15; // share of questions pulled from sections you've already mastered

function blank() { return { sections: {}, focus: null, total: 0 }; }
let state = load();

function load() {
  try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return blank(); }
}
const listeners = new Set();
function save() {
  state.updated = Date.now();
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  listeners.forEach((fn) => fn(state));
}

/** Called after every change; the sync module uses this to upload. */
export function onSave(fn) { listeners.add(fn); }
export function exportState() { return JSON.parse(JSON.stringify(state)); }
/** Replace all progress (e.g. with a saved copy loaded by username). Does not trigger onSave. */
export function importState(data) {
  state = { ...blank(), ...(data || {}) };
  retry = [];
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  document.dispatchEvent(new CustomEvent('ma230:progress'));
}
/** Credits, achievements and counters for the reward layer (see rewards.js). */
export function gameState() {
  state.game ||= { xp: 0, badges: {}, stats: {} };
  state.game.badges ||= {};
  return state.game;
}
export function saveGame() { save(); }
export const hasProgress = () => Object.values(state.sections).some((s) => s.h?.length);

function sec(id) {
  if (!state.sections[id]) state.sections[id] = { h: [], kinds: {}, mastered: null };
  return state.sections[id];
}

export function status(id) {
  const s = state.sections[id] || { h: [], kinds: {}, mastered: null };
  const kinds = Object.keys(byId[id].kinds);
  const recent = s.h.slice(-RULES.window);
  let streak = 0;
  for (let i = s.h.length - 1; i >= 0 && s.h[i][1]; i--) streak++;
  const covered = kinds.filter((k) => s.kinds[k]?.right > 0).length;
  const rightRecent = recent.filter((x) => x[1]).length;
  const parts = [
    Math.min(s.h.length / RULES.minAnswered, 1),
    Math.min(rightRecent / RULES.windowRight, 1),
    Math.min(streak / RULES.streak, 1),
    covered / kinds.length,
  ];
  return {
    answered: s.h.length,
    right: s.h.filter((x) => x[1]).length,
    recent: recent.map((x) => !!x[1]),
    rightRecent,
    streak,
    covered,
    kindsTotal: kinds.length,
    mastered: !!s.mastered,
    progress: s.mastered ? 1 : parts.reduce((a, b) => a + b, 0) / parts.length,
    started: s.h.length > 0,
    weakKinds: kinds.filter((k) => (s.kinds[k]?.wrong || 0) > (s.kinds[k]?.right || 0)),
  };
}

function meetsMastery(id) {
  const st = status(id);
  return st.answered >= RULES.minAnswered
    && st.rightRecent >= RULES.windowRight
    && st.streak >= RULES.streak
    && (!RULES.coverAll || st.covered === st.kindsTotal);
}

/** The section you're working on: your chosen one, else the first not yet mastered. */
export function focusSection() {
  if (state.focus && byId[state.focus]) return byId[state.focus];
  return SECTIONS.find((s) => !state.sections[s.id]?.mastered) || null;
}
export function setFocus(id) { state.focus = id && byId[id] ? id : null; save(); }

let lastKind = null;
let retry = []; // [{ section, kind, due }]: missed types come back two questions later
let lastWasRetry = false;

/** Next question for the focus section (sometimes a review from a mastered one). */
export function nextQuestion() {
  const focus = focusSection();
  if (!focus) return null;
  state.total = (state.total || 0) + 1;

  // A missed type comes back soon, but never twice in a row, so other types still get their turn.
  const due = lastWasRetry ? -1 : retry.findIndex((r) => r.due <= state.total);
  lastWasRetry = false;
  if (due >= 0) {
    const r = retry.splice(due, 1)[0];
    if (byId[r.section]) { lastWasRetry = true; return build(byId[r.section], r.kind, { retry: true, review: r.section !== focus.id }); }
  }

  const mastered = SECTIONS.filter((s) => s.id !== focus.id && state.sections[s.id]?.mastered);
  if (mastered.length && chance(REVIEW_CHANCE)) {
    const s = pick(mastered);
    return build(s, pick(Object.keys(s.kinds)), { review: true });
  }

  const s = sec(focus.id);
  const kinds = Object.keys(focus.kinds).map((k) => {
    const st = s.kinds[k] || { right: 0, wrong: 0 };
    let w = 1;
    if (!st.right) w += 3;                     // not yet shown you can do it
    if (st.wrong > st.right) w += 2;           // you've been missing these
    if (k === lastKind) w *= 0.12;             // avoid back-to-back repeats
    return [k, w];
  });
  return build(focus, weighted(kinds), {});
}

function build(section, kind, flags) {
  lastKind = kind;
  const q = section.kinds[kind].gen();
  return { ...q, section: section.id, kind, kindLabel: section.kinds[kind].label, ...flags };
}

/** Record an answer. Returns { justMastered } for the section answered. */
export function record(q, ok) {
  const s = sec(q.section);
  s.h.push([q.kind, ok ? 1 : 0, Date.now()]);
  if (s.h.length > 80) s.h = s.h.slice(-80);
  const k = (s.kinds[q.kind] ||= { right: 0, wrong: 0 });
  ok ? k.right++ : k.wrong++;
  if (!ok && !retry.some((r) => r.section === q.section && r.kind === q.kind)) {
    retry.push({ section: q.section, kind: q.kind, due: state.total + 2 });
  }
  let justMastered = false;
  if (!s.mastered && meetsMastery(q.section)) {
    s.mastered = Date.now();
    justMastered = true;
    if (state.focus === q.section) state.focus = null;
  }
  save();
  return { justMastered };
}

export function resetSection(id) { delete state.sections[id]; if (state.focus === id) state.focus = null; save(); }
export function resetAll() { state = blank(); retry = []; save(); }
export function overall() {
  const done = SECTIONS.filter((s) => state.sections[s.id]?.mastered).length;
  return { done, total: SECTIONS.length };
}
export function nextAfter(id) {
  const i = SECTIONS.findIndex((s) => s.id === id);
  return SECTIONS.slice(i + 1).concat(SECTIONS.slice(0, i)).find((s) => !state.sections[s.id]?.mastered) || null;
}
