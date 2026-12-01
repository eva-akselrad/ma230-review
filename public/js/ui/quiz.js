// The practice view: one question at a time, feedback, mastery meter, auto-advance.
import { md, block, esc } from '../core/math.js';
import { nextQuestion, record, status, focusSection, setFocus, nextAfter, overall, RULES } from '../core/engine.js';
import { SECTIONS, byId } from '../sections/index.js';
import { figureHTML, vennSVG, bindVenn } from './figures.js';

export function mountQuiz(root) {
  const params = new URLSearchParams(location.search);
  if (params.has('s') && byId[params.get('s')]) setFocus(params.get('s'));

  const el = {
    head: root.querySelector('[data-q-head]'),
    card: root.querySelector('[data-q-card]'),
  };
  let q = null, answered = false, pickState = null;

  function renderHead() {
    const s = focusSection();
    if (!s) { el.head.innerHTML = ''; return; }
    const st = status(s.id);
    const o = overall();
    const dots = Array.from({ length: RULES.window }, (_, i) => {
      const v = st.recent[i - (RULES.window - st.recent.length)];
      return `<span class="dot${v === true ? ' is-right' : v === false ? ' is-wrong' : ''}"></span>`;
    }).join('');
    el.head.innerHTML = `
      <div class="qh-top">
        <p class="qh-where">Chapter ${s.chapter} · Sheet ${s.sheet.length > 1 ? 'problems' : 'problem'} ${s.sheet.join(' & ')} · Section ${SECTIONS.indexOf(s) + 1} of ${SECTIONS.length}</p>
        <label class="qh-switch"><span class="sr">Switch section</span>
          <select data-switch>${SECTIONS.map((x, i) => `<option value="${x.id}"${x.id === s.id ? ' selected' : ''}>${i + 1}. ${esc(x.title)}${status(x.id).mastered ? ' ✓' : ''}</option>`).join('')}</select>
        </label>
      </div>
      <h1 class="qh-title"><span class="mark">${esc(s.title)}</span></h1>
      <div class="meter" aria-label="Mastery progress">
        <div class="meter-row">
          <span class="meter-label">Last ${RULES.window}</span>
          <span class="dots" aria-label="${st.rightRecent} of the last ${st.recent.length} right">${dots}</span>
          <span class="meter-need">need ${RULES.windowRight} right</span>
        </div>
        <ul class="meter-stats">
          <li class="${st.streak >= RULES.streak ? 'is-met' : ''}"><b>${st.streak}</b> in a row <span>/ ${RULES.streak}</span></li>
          <li class="${st.covered === st.kindsTotal ? 'is-met' : ''}"><b>${st.covered}</b> of ${st.kindsTotal} question types</li>
          <li class="${st.answered >= RULES.minAnswered ? 'is-met' : ''}"><b>${st.answered}</b> answered <span>/ ${RULES.minAnswered}</span></li>
          <li class="meter-overall">${o.done} of ${o.total} sections mastered</li>
        </ul>
        <div class="bar"><span style="width:${Math.round(st.progress * 100)}%"></span></div>
      </div>`;
    el.head.querySelector('[data-switch]').addEventListener('change', (e) => { setFocus(e.target.value); next(); });
  }

  function next() {
    q = nextQuestion();
    answered = false;
    renderHead();
    if (!q) return renderAllDone();
    renderQuestion();
  }

  function renderAllDone() {
    el.card.innerHTML = `<div class="done">
      <h2>Every section mastered.</h2>
      <p>That's all fourteen. Pick any section to keep it fresh, or read through the <a href="/sheet">review sheet</a> with answers one more time.</p>
    </div>`;
  }

  function renderQuestion() {
    const s = byId[q.section];
    const tag = q.review ? `<span class="tag">Review · ${esc(s.title)}</span>` : q.retry ? '<span class="tag tag-retry">Another try at this type</span>' : '';
    el.card.innerHTML = `
      <p class="q-meta"><span>${esc(q.kindLabel)}</span>${tag}</p>
      <div class="q-prompt">${block(q.prompt)}</div>
      ${figureHTML(q.figure)}
      <div class="q-answer" data-answer></div>
      <div class="q-actions" data-actions></div>
      <div class="q-feedback" data-feedback aria-live="polite"></div>`;
    renderAnswer();
    renderActions();
    const first = el.card.querySelector('input, .choice, .step');
    if (first && matchMedia('(hover: hover)').matches) first.focus({ preventScroll: true });
  }

  function renderAnswer() {
    const box = el.card.querySelector('[data-answer]');
    pickState = null;
    if (q.type === 'choice' || q.type === 'multi') {
      pickState = new Set();
      box.innerHTML = `<div class="choices${q.type === 'multi' ? ' is-multi' : ''}" role="${q.type === 'multi' ? 'group' : 'radiogroup'}">
        ${q.choices.map((c, i) => `<button type="button" class="choice" data-i="${i}" role="${q.type === 'multi' ? 'checkbox' : 'radio'}" aria-checked="false"><span class="key">${i + 1}</span><span class="choice-text">${md(c, { big: true })}</span></button>`).join('')}
      </div>${q.type === 'multi' ? '<p class="hint">Select all that apply, then check.</p>' : ''}`;
      box.querySelectorAll('.choice').forEach((b) => b.addEventListener('click', () => choose(+b.dataset.i)));
    } else if (q.type === 'input') {
      box.innerHTML = `<form class="input-row" data-form>
        <input type="text" inputmode="${q.mode === 'number' || q.mode === 'list' ? 'text' : 'text'}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(q.placeholder || '')}" aria-label="Your answer">
      </form><p class="hint" data-hint>${q.mode === 'number' ? 'Expressions work: <code>2^27 - 2</code>, <code>(3^7-1)/2</code>, <code>-3/2</code>.' : ''}</p>`;
      box.querySelector('[data-form]').addEventListener('submit', (e) => { e.preventDefault(); check(); });
    } else if (q.type === 'venn') {
      pickState = { mask: 0 };
      box.innerHTML = `<div class="venn-wrap">${vennSVG(q.sets, 0, { interactive: true, label: 'Click regions to shade them' })}</div>`;
      bindVenn(box, q.sets, () => pickState.mask, (m) => { pickState.mask = m; });
    } else if (q.type === 'order') {
      pickState = [];
      drawOrder();
    }
  }

  function drawOrder() {
    const box = el.card.querySelector('[data-answer]');
    const placed = pickState;
    box.innerHTML = `<div class="order">
      <ol class="order-built">${placed.map((i, k) => `<li><button type="button" class="step is-placed" data-k="${k}"><span class="key">${k + 1}</span><span class="choice-text">${md(q.steps[i], { big: true })}</span></button></li>`).join('') || '<li class="order-empty">Click the steps below in the right order.</li>'}</ol>
      <div class="order-pool">${q.steps.map((s, i) => (placed.includes(i) ? '' : `<button type="button" class="step" data-i="${i}"><span class="choice-text">${md(s, { big: true })}</span></button>`)).join('')}</div>
    </div>`;
    box.querySelectorAll('.order-pool .step').forEach((b) => b.addEventListener('click', () => { if (answered) return; placed.push(+b.dataset.i); drawOrder(); renderActions(); }));
    box.querySelectorAll('.order-built .step').forEach((b) => b.addEventListener('click', () => { if (answered) return; placed.splice(+b.dataset.k, 1); drawOrder(); renderActions(); }));
  }

  function choose(i) {
    if (answered) return;
    if (q.type === 'choice') { pickState = new Set([i]); }
    else { pickState.has(i) ? pickState.delete(i) : pickState.add(i); }
    el.card.querySelectorAll('.choice').forEach((b) => {
      const on = pickState.has(+b.dataset.i);
      b.classList.toggle('is-picked', on);
      b.setAttribute('aria-checked', on);
    });
    if (q.type === 'choice') check();
  }

  function renderActions() {
    const box = el.card.querySelector('[data-actions]');
    if (answered) {
      box.innerHTML = '<button type="button" class="btn btn-primary" data-next>Next question <kbd>Enter</kbd></button>';
      box.querySelector('[data-next]').addEventListener('click', advance);
      box.querySelector('[data-next]').focus({ preventScroll: true });
      return;
    }
    const canCheck = q.type !== 'choice';
    box.innerHTML = `${canCheck ? `<button type="button" class="btn btn-primary" data-check>Check <kbd>Enter</kbd></button>` : ''}
      <button type="button" class="btn btn-quiet" data-giveup>Show me the answer</button>`;
    box.querySelector('[data-check]')?.addEventListener('click', check);
    box.querySelector('[data-giveup]').addEventListener('click', () => finish(false, { gaveUp: true }));
  }

  function check() {
    if (answered) return;
    if (q.type === 'choice' || q.type === 'multi') {
      if (q.type === 'choice' && !pickState.size) return;
      const want = new Set(q.type === 'choice' ? [q.answer] : q.answer);
      const ok = want.size === pickState.size && [...want].every((i) => pickState.has(i));
      return finish(ok);
    }
    if (q.type === 'input') {
      const input = el.card.querySelector('input');
      if (!input.value.trim()) { input.focus(); return; }
      const res = q.check(input.value);
      if (res.error) { el.card.querySelector('[data-hint]').innerHTML = `<span class="err">${esc(res.error)}</span>`; return; }
      return finish(res.ok, { note: res.note });
    }
    if (q.type === 'venn') return finish(pickState.mask === q.answer);
    if (q.type === 'order') {
      if (pickState.length < q.steps.length) { el.card.querySelector('.order-empty, .order-pool')?.classList.add('nudge'); return; }
      return finish(pickState.every((i, k) => q.correct[i] === k));
    }
  }

  function finish(ok, { gaveUp = false, note } = {}) {
    answered = true;
    const { justMastered } = record(q, ok);
    // Mark up the answer area
    if (q.type === 'choice' || q.type === 'multi') {
      const want = new Set(q.type === 'choice' ? [q.answer] : q.answer);
      el.card.querySelectorAll('.choice').forEach((b) => {
        const i = +b.dataset.i;
        b.disabled = true;
        if (want.has(i)) b.classList.add('is-right');
        else if (pickState.has(i)) b.classList.add('is-wrong');
      });
    }
    if (q.type === 'input') el.card.querySelector('input').readOnly = true;
    if (q.type === 'venn') el.card.querySelector('svg.venn').classList.add('is-locked');

    const showAnswer = !ok && q.type !== 'choice' && q.type !== 'multi';
    let answerBlock = '';
    if (showAnswer) {
      if (q.type === 'venn') answerBlock = `<div class="fb-answer"><p class="fb-label">Correct shading</p><figure class="fig fig-small">${vennSVG(q.sets, q.answer)}</figure></div>`;
      else if (q.type === 'order') answerBlock = `<div class="fb-answer"><p class="fb-label">Correct order</p><ol class="fb-steps">${q.correct.map((_, k) => `<li>${md(q.steps[q.correct.indexOf(k)])}</li>`).join('')}</ol></div>`;
      else answerBlock = `<div class="fb-answer"><p class="fb-label">Answer</p><p>${md(q.answerText)}</p></div>`;
    }
    const fb = el.card.querySelector('[data-feedback]');
    fb.className = `q-feedback ${ok ? 'is-right' : 'is-wrong'}`;
    fb.innerHTML = `
      <p class="fb-verdict">${ok ? 'Right.' : gaveUp ? 'Here\'s how it goes.' : 'Not quite.'}${note ? ` <span>${esc(note)}</span>` : ''}${!ok ? ' <span>A fresh version of this type comes back in two questions.</span>' : ''}</p>
      ${answerBlock}
      <div class="fb-explain">${block(q.explain)}</div>`;
    renderActions();
    renderHead();
    if (justMastered && !q.review) celebrate(q.section);
  }

  function celebrate(id) {
    const s = byId[id];
    const st = status(id);
    const nxt = nextAfter(id);
    el.card.insertAdjacentHTML('beforeend', `<div class="mastered" role="status">
      <p class="mastered-kicker">Section mastered</p>
      <h2>${esc(s.title)}</h2>
      <p>${st.answered} answered, ${st.rightRecent} of your last ${RULES.window} right, every question type covered. It will still turn up now and then as review.</p>
      ${nxt ? `<p>Up next: <strong>${esc(nxt.title)}</strong> (sheet ${nxt.sheet.join(' & ')}).</p>` : '<p>That was the last one.</p>'}
    </div>`);
    const btn = el.card.querySelector('[data-next]');
    if (btn && nxt) btn.innerHTML = `Start ${esc(nxt.title)} <kbd>Enter</kbd>`;
  }

  function advance() { next(); window.scrollTo({ top: Math.min(window.scrollY, root.offsetTop), behavior: 'instant' }); }

  function onKey(e) {
    if (!root.isConnected) { document.removeEventListener('keydown', onKey); return; }
    if (document.documentElement.classList.contains('sm-open')) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const inInput = e.target.matches?.('input, select, textarea');
    if (e.key === 'Enter' && !inInput) {
      if (e.target.matches?.('button') && !e.target.matches('.choice, .step')) return; // let buttons act
      e.preventDefault();
      answered ? advance() : check();
      return;
    }
    if (!inInput && !answered && /^[1-9]$/.test(e.key) && q && (q.type === 'choice' || q.type === 'multi')) {
      const i = +e.key - 1; if (i < q.choices.length) choose(i);
    }
  }
  document.addEventListener('keydown', onKey);
  next();
}
