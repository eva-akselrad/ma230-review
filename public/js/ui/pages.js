// Sections overview and the review sheet page.
import { block, esc } from '../core/math.js';
import { SECTIONS } from '../sections/index.js';
import { vennSVG, arrowsSVG } from './figures.js';
import { status, overall, resetSection, resetAll, focusSection, RULES } from '../core/engine.js';

export function mountSections(root) {
  const list = root.querySelector('[data-list]');
  const summary = root.querySelector('[data-summary]');
  function draw() {
    const o = overall();
    const focus = focusSection();
    summary.innerHTML = `<b>${o.done}</b> of ${o.total} mastered${focus ? `. Working on <a href="/?s=${focus.id}">${esc(focus.title)}</a>.` : '.'}`;
    let lastCh = null;
    list.innerHTML = SECTIONS.map((s, i) => {
      const st = status(s.id);
      const head = s.chapter !== lastCh ? `<li class="ch-head"><h2>Chapter ${s.chapter}</h2></li>` : '';
      lastCh = s.chapter;
      const state = st.mastered ? 'Mastered' : st.started ? `${Math.round(st.progress * 100)}%` : 'Not started';
      return `${head}<li class="sec${st.mastered ? ' is-mastered' : ''}${focus?.id === s.id ? ' is-focus' : ''}">
        <span class="sec-num">${i + 1}</span>
        <div class="sec-body">
          <h3><a href="/?s=${s.id}">${esc(s.title)}</a></h3>
          <p>${esc(s.blurb)}</p>
          <p class="sec-meta">Sheet ${s.sheet.join(' & ')} · ${st.kindsTotal} question types${st.started ? ` · ${st.answered} answered, ${st.right} right` : ''}</p>
          <div class="bar"><span style="width:${Math.round(st.progress * 100)}%"></span></div>
        </div>
        <div class="sec-side">
          <span class="sec-state">${state}</span>
          ${st.started ? `<button type="button" class="link-btn" data-reset="${s.id}">Reset</button>` : ''}
        </div>
      </li>`;
    }).join('');
    list.querySelectorAll('[data-reset]').forEach((b) => b.addEventListener('click', () => {
      if (confirm('Reset progress for this section?')) { resetSection(b.dataset.reset); draw(); }
    }));
  }
  root.querySelector('[data-reset-all]')?.addEventListener('click', () => {
    if (confirm('Erase all progress in every section?')) { resetAll(); draw(); }
  });
  const rules = root.querySelector('[data-rules]');
  if (rules) rules.textContent = `A section counts as mastered once you've answered at least ${RULES.minAnswered}, got ${RULES.windowRight} of your last ${RULES.window} right, are on a streak of ${RULES.streak}, and have gotten every question type right at least once.`;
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
  root.querySelectorAll('[data-arrows]').forEach((n) => {
    n.innerHTML = arrowsSVG({ X: ['a', 'b', 'c', 'd'], Y: ['e', 'f', 'g'], f: { a: 'f', b: 'g', c: 'e', d: 'f' } });
  });
}
