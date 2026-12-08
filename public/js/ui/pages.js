// Sections overview and the review sheet page.
import { block, esc } from '../core/math.js';
import { COURSES } from '../sections/index.js';
import { vennSVG, arrowsSVG, circuitSVG } from './figures.js';
import { V, NOT, AND, OR } from '../core/logic.js';
import { CHAMBER } from './voice.js';
import { summary as gameSummary } from '../core/rewards.js';
import { status, overall, resetSection, resetCourse, focusSection, RULES, sections, currentCourse, setCourse } from '../core/engine.js';

export function mountSections(root) {
  const tabs = root.querySelector('[data-course-tabs]');
  const params = new URLSearchParams(location.search);
  if (params.has('c')) setCourse(params.get('c'));
  function renderTabs() {
    if (!tabs) return;
    const c = currentCourse();
    tabs.innerHTML = COURSES.map((x) => { const o = overall(x.id); return `<button type="button" role="tab" class="course-tab${x.id === c.id ? ' is-on' : ''}" aria-selected="${x.id === c.id}" data-course="${x.id}"><b>${esc(x.title)}</b><span>${esc(x.subtitle)} · ${o.done}/${o.total}</span></button>`; }).join('');
    tabs.querySelectorAll('[data-course]').forEach((b) => b.addEventListener('click', () => { setCourse(b.dataset.course); draw(); }));
  }
  const list = root.querySelector('[data-list]');
  const summary = root.querySelector('[data-summary]');
  function draw() {
    const o = overall();
    const focus = focusSection();
    summary.innerHTML = `<b>${o.done}</b> of ${o.total} chambers complete${focus ? `. Currently testing: <a href="/?c=${currentCourse().id}&s=${focus.id}">${esc(focus.title)}</a>.` : '. The facility has nothing left to test you on.'}`;
    let lastCh = null;
    renderTabs();
    list.innerHTML = sections().map((s, i) => {
      const st = status(s.id);
      const head = s.group !== lastCh ? `<li class="ch-head"><h2>${esc(s.group)}</h2></li>` : '';
      lastCh = s.group;
      const state = st.mastered ? 'Complete' : st.started ? `${Math.round(st.progress * 100)}%` : 'Untested';
      return `${head}<li class="sec${st.mastered ? ' is-mastered' : ''}${focus?.id === s.id ? ' is-focus' : ''}">
        <span class="sec-num">${String(i + 1).padStart(2, '0')}</span>
        <div class="sec-body">
          <h3><a href="/?c=${currentCourse().id}&s=${s.id}">${esc(s.title)}</a></h3>
          <p>${esc(s.blurb)}</p>
          <p class="sec-quip">${esc(CHAMBER[s.id] || '')}</p>
          <p class="sec-meta">Sheet ${s.sheet.join(' & ')} · ${st.kindsTotal} question types${st.started ? ` · ${st.answered} answered, ${st.right} right` : ''}</p>
          <div class="bar"><span style="width:${Math.round(st.progress * 100)}%"></span></div>
        </div>
        <div class="sec-side">
          <span class="sec-state">${state}</span>
          ${st.started ? `<button type="button" class="link-btn" data-reset="${s.id}">Reset</button>` : ''}
        </div>
      </li>`;
    }).join('');
    const awards = root.querySelector('[data-awards]');
    if (awards) {
      const g = gameSummary();
      const got = g.badges.filter((b) => b.at).length;
      awards.innerHTML = `
        <div class="awards-head">
          <h2>Personnel file</h2>
          <p><b>${g.xp.toLocaleString()}</b> test credits · Clearance <b>${g.level}</b>, ${esc(g.rank)} · best streak <b>${g.best}</b></p>
          <div class="bar"><span style="width:${Math.round((g.into / g.span) * 100)}%"></span></div>
          <p class="fine">${g.span - g.into} credits to clearance ${g.level + 1}. Achievements: ${got} of ${g.badges.length}.</p>
        </div>
        <ul class="awards">${g.badges.map((b) => `<li class="${b.at ? 'is-got' : ''}"><span class="award-icon" aria-hidden="true"></span><div><p class="award-name">${b.at ? esc(b.name) : 'Classified'}</p><p class="award-desc">${esc(b.desc)}</p></div></li>`).join('')}</ul>`;
    }
    list.querySelectorAll('[data-reset]').forEach((b) => b.addEventListener('click', () => {
      if (confirm('Reset this chamber? Your progress here will be incinerated.')) { resetSection(b.dataset.reset); draw(); }
    }));
  }
  root.querySelector('[data-reset-all]')?.addEventListener('click', () => {
    if (confirm(`Erase all progress in the ${currentCourse().title} chambers? Credits and achievements stay. The Proctor will pretend it never met you.`)) { resetCourse(); draw(); }
  });
  document.addEventListener('ma230:progress', function redraw() {
    if (!root.isConnected) return document.removeEventListener('ma230:progress', redraw);
    draw();
  });
  const rules = root.querySelector('[data-rules]');
  if (rules) rules.textContent = `Testing protocol: a chamber is complete once you have answered at least ${RULES.minAnswered}, got ${RULES.windowRight} of your last ${RULES.window} right, are on a streak of ${RULES.streak}, and have gotten every question type right at least once. The protocol is not negotiable. The Proctor checked.`;
  draw();
}

/** Render every [data-md] element's text as math-aware markdown. */
export function renderMarkdown(root) {
  root.querySelectorAll('[data-md]').forEach((n) => {
    if (n.dataset.done) return;
    n.innerHTML = block(n.textContent.replace(/^\n+|\s+$/g, '').replace(/^ {2,}/gm, ''));
    n.dataset.done = '1';
  });
  root.querySelectorAll('[data-venn]').forEach((n) => { n.innerHTML = vennSVG(+n.dataset.sets, +n.dataset.venn); });
  root.querySelectorAll('[data-circuit]').forEach((n) => {
    // Final sheet 2(b): (P ∧ Q ∧ R) ∨ (P ∧ ¬Q ∧ R) ∨ (¬P ∧ ¬Q ∧ R)
    const and3 = (a, b, c) => AND(AND(a, b), c);
    n.innerHTML = circuitSVG(OR(OR(and3(V('P'), V('Q'), V('R')), and3(V('P'), NOT(V('Q')), V('R'))), and3(NOT(V('P')), NOT(V('Q')), V('R'))));
  });
  root.querySelectorAll('[data-arrows]').forEach((n) => {
    n.innerHTML = arrowsSVG({ X: ['a', 'b', 'c', 'd'], Y: ['e', 'f', 'g'], f: { a: 'f', b: 'g', c: 'e', d: 'f' } });
  });
}
