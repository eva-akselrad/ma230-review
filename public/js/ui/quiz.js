// The practice view: one question at a time, feedback, mastery meter, auto-advance.
import { md, block, esc } from '../core/math.js';
import { nextQuestion, record, status, focusSection, setFocus, nextAfter, overall, RULES, sections, sectionById, setCourse, currentCourse } from '../core/engine.js';
import { COURSES } from '../sections/index.js';
import { figureHTML, vennSVG, bindVenn } from './figures.js';
import { line, CHAMBER, TEXT } from './voice.js';
import * as fx from './fx.js';
import { scoreAnswer, summary, comboOf, rankOf } from '../core/rewards.js';
import { soundOn, toggleSound } from './fx.js';

const INPUT_HINT = {
  number: 'Whole number. A minus sign is fine.',
  list: 'Separate the numbers with commas or spaces.',
  set: 'Separate elements with spaces. Type none for the empty set.',
  text: 'Just the characters, no spaces needed.',
};

export function mountQuiz(root) {
  const params = new URLSearchParams(location.search);
  if (params.has('c')) setCourse(params.get('c'));
  if (params.has('s') && sectionById(params.get('s'))) setFocus(params.get('s'));

  const el = {
    head: root.querySelector('[data-q-head]'),
    card: root.querySelector('[data-q-card]'),
  };
  let q = null, answered = false, pickState = null, shownAt = 0, shownXp = null;

  function renderHead() {
    const s = focusSection();
    if (!s) { el.head.innerHTML = ''; return; }
    const st = status(s.id);
    const o = overall();
    const dots = Array.from({ length: RULES.window }, (_, i) => {
      const v = st.recent[i - (RULES.window - st.recent.length)];
      return `<span class="dot${v === true ? ' is-right' : v === false ? ' is-wrong' : ''}"></span>`;
    }).join('');
    const idx = sections().indexOf(s);
    const pad = (n) => String(n).padStart(2, '0');
    el.head.innerHTML = `
      ${courseTabs()}
      <div class="sign">
        <div class="sign-num" aria-hidden="true">${pad(idx + 1)}<small>/${sections().length}</small></div>
        <div class="sign-body">
          <p class="sign-kicker">${esc(currentCourse().title)} · Test chamber ${pad(idx + 1)} · ${esc(s.group)} · Sheet ${s.sheet.length > 1 ? 'problems' : 'problem'} ${s.sheet.join(' & ')}</p>
          <h1 class="qh-title">${esc(s.title)}</h1>
          <ol style="grid-template-columns: repeat(${sections().length}, 1fr)" class="sign-cells" aria-label="${o.done} of ${o.total} chambers complete">${sections().map((x, i) => `<li class="${status(x.id).mastered ? 'is-done' : ''}${i === idx ? ' is-here' : ''}" title="${i + 1}. ${esc(x.title)}"></li>`).join('')}</ol>
        </div>
      </div>
      ${hudHTML(st)}
      <p class="proctor"><span class="proctor-name">Proctor</span>${esc(CHAMBER[s.id] || '')}</p>
      <div class="qh-top">
        <button type="button" class="sound-btn" data-sound aria-pressed="${soundOn()}">Sound ${soundOn() ? 'on' : 'off'}</button>
        <label class="qh-switch"><span class="qh-switch-label">Change chamber</span>
          <select data-switch>${sections().map((x, i) => `<option value="${x.id}"${x.id === s.id ? ' selected' : ''}>${pad(i + 1)}. ${esc(x.title)}${status(x.id).mastered ? ' (complete)' : ''}</option>`).join('')}</select>
        </label>
      </div>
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
          <li class="meter-overall">${o.done} of ${o.total} chambers complete</li>
        </ul>
        <div class="bar"><span style="width:${Math.round(st.progress * 100)}%"></span></div>
      </div>`;
    el.head.querySelectorAll('[data-course]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.course === currentCourse().id) return;
      setCourse(b.dataset.course);
      const u = new URL(location.href); u.searchParams.set('c', b.dataset.course); u.searchParams.delete('s');
      history.replaceState(history.state, '', u);
      next();
    }));
    el.head.querySelector('[data-switch]').addEventListener('change', (e) => { setFocus(e.target.value); next(); });
    el.head.querySelector('[data-sound]').addEventListener('click', (e) => {
      const on = toggleSound();
      e.currentTarget.textContent = `Sound ${on ? 'on' : 'off'}`;
      e.currentTarget.setAttribute('aria-pressed', on);
    });
  }

  function courseTabs() {
    const c = currentCourse();
    return `<div class="course-tabs" role="tablist" aria-label="Course">${COURSES.map((x) => {
      const o = overall(x.id);
      return `<button type="button" role="tab" class="course-tab${x.id === c.id ? ' is-on' : ''}" aria-selected="${x.id === c.id}" data-course="${x.id}"><b>${esc(x.title)}</b><span>${esc(x.subtitle)} · ${o.done}/${o.total}</span></button>`;
    }).join('')}</div>`;
  }

  function hudHTML(st) {
    const g = summary();
    const combo = comboOf(st.streak);
    return `<div class="hud">
      <p class="hud-credits"><b data-xp>${(shownXp ?? g.xp).toLocaleString()}</b> test credits</p>
      <p class="hud-level">Clearance <b>${g.level}</b> · ${esc(g.rank)}<span class="hud-bar"><span style="width:${Math.round((g.into / g.span) * 100)}%"></span></span></p>
      <p class="hud-combo combo-${combo}${combo > 1 ? ' is-on' : ''}" title="Correct answers in a row raise the multiplier">×${combo}<span>combo</span></p>
    </div>`;
  }

  /** Roll the credits number up to its new value. */
  function countUp() {
    const elx = el.head.querySelector('[data-xp]');
    const to = summary().xp;
    const from = shownXp ?? to;
    shownXp = to;
    if (!elx || from === to) return;
    elx.parentElement.classList.add('is-counting');
    const t0 = performance.now(), dur = 700;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      elx.textContent = Math.round(from + (to - from) * (1 - (1 - k) ** 3)).toLocaleString();
      if (k < 1) requestAnimationFrame(step); else elx.parentElement.classList.remove('is-counting');
    };
    requestAnimationFrame(step);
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
      <h2>${esc(TEXT.allDone.title)}</h2>
      <p>${esc(TEXT.allDone.body)}</p>
      <p>Pick any chamber above to keep it fresh, or reread the <a href="/sheet">review sheet</a>.</p>
    </div>`;
  }

  function renderQuestion() {
    const s = sectionById(q.section);
    const tag = q.review ? `<span class="tag">${esc(TEXT.reviewTag(s.title))}</span>` : q.retry ? `<span class="tag tag-retry">${esc(TEXT.retryTag)}</span>` : '';
    el.card.innerHTML = `
      <p class="q-meta"><span>${esc(q.kindLabel)}</span>${tag}</p>
      <div class="q-prompt">${block(q.prompt)}</div>
      ${figureHTML(q.figure)}
      <div class="q-answer" data-answer></div>
      <div class="q-actions" data-actions></div>
      <div class="q-feedback" data-feedback aria-live="polite"></div>`;
    renderAnswer();
    shownAt = performance.now();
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
      </div>${q.type === 'multi' ? `<p class="hint">${esc(TEXT.multiHint)}</p>` : ''}`;
      box.querySelectorAll('.choice').forEach((b) => b.addEventListener('click', () => choose(+b.dataset.i)));
    } else if (q.type === 'input') {
      box.innerHTML = `<form class="input-row" data-form>
        <input type="text" inputmode="${q.mode === 'number' || q.mode === 'list' ? 'text' : 'text'}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${esc(q.placeholder || '')}" aria-label="Your answer">
      </form><p class="hint" data-hint>${esc(INPUT_HINT[q.mode] || '')}</p>`;
      box.querySelector('[data-form]').addEventListener('submit', (e) => { e.preventDefault(); check(); });
    } else if (q.type === 'venn') {
      pickState = { mask: 0 };
      box.innerHTML = `<div class="venn-wrap">${vennSVG(q.sets, 0, { interactive: true, label: 'Click regions to shade them' })}</div><p class="hint">${esc(TEXT.vennHint)}</p>`;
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
      <ol class="order-built">${placed.map((i, k) => `<li><button type="button" class="step is-placed" data-k="${k}"><span class="key">${k + 1}</span><span class="choice-text">${md(q.steps[i], { big: true })}</span></button></li>`).join('') || `<li class="order-empty">${esc(TEXT.orderEmpty)}</li>`}</ol>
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
      box.innerHTML = `<button type="button" class="btn btn-primary" data-next>${TEXT.next} <kbd>Enter</kbd></button>`;
      box.querySelector('[data-next]').addEventListener('click', advance);
      box.querySelector('[data-next]').focus({ preventScroll: true });
      return;
    }
    const canCheck = q.type !== 'choice';
    box.innerHTML = `${canCheck ? `<button type="button" class="btn btn-primary" data-check>${TEXT.check} <kbd>Enter</kbd></button>` : ''}
      <button type="button" class="btn btn-quiet" data-giveup>${TEXT.giveUp}</button>`;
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
      if (res.error) { el.card.querySelector('[data-hint]').innerHTML = `<span class="err">${esc(TEXT.unreadable)}</span>`; return; }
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
    const score = scoreAnswer({ q, ok, gaveUp, ms: performance.now() - shownAt });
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
      <p class="fb-verdict">${ok ? 'Correct.' : gaveUp ? 'Assistance provided.' : 'Incorrect.'}</p>
      <p class="proctor proctor-fb"><span class="proctor-name">Proctor</span>${esc(quip(ok, gaveUp))}${note ? ` ${esc(note)}` : ''}</p>
      ${answerBlock}
      <div class="fb-explain">${block(q.explain)}</div>`;
    renderActions();
    renderHead();
    reward(ok, gaveUp, score);
    if (justMastered && !q.review) celebrate(q.section);
  }

  // The dopamine department.
  function reward(ok, gaveUp, score) {
    countUp();
    score.newBadges.forEach((b, i) => fx.toast(b, 900 + i * 700));
    if (!ok) el.card.classList.remove('is-hot');
    const dots = el.head.querySelectorAll('.dots .dot');
    dots[dots.length - 1]?.classList.add('is-new');
    if (!ok) {
      if (!gaveUp) { fx.wrong(); el.card.classList.remove('fx-nudge'); void el.card.offsetWidth; el.card.classList.add('fx-nudge'); }
      return;
    }
    const st = status(q.section);
    if (st.streak > 1) el.head.querySelector('.meter-stats li')?.classList.add('is-bump');
    const anchor = el.card.querySelector('.choice.is-right') || el.card.querySelector('.input-row input, svg.venn, .order-built') || el.card.querySelector('.fb-verdict');
    fx.correct(anchor, st.streak);
    fx.points(anchor, score);
    el.card.classList.toggle('is-hot', st.streak >= 5);
    if (comboOf(st.streak) > comboOf(st.streak - 1)) el.head.querySelector('.hud-combo')?.classList.add('is-bump');
    if (score.levelAfter > score.levelBefore) setTimeout(() => fx.levelUp(score.levelAfter, rankOf(score.levelAfter)), 500);
  }

  // The headline already says Correct/Incorrect, so drop it from the start of the Proctor's line.
  const quip = (ok, gaveUp) => pickQuip(ok, gaveUp).replace(/^(Correct|Right|Incorrect|Wrong|No|Not quite)\.\s*/, '');
  function pickQuip(ok, gaveUp) {
    if (gaveUp) return line('gaveUp');
    if (!ok) return line('wrong');
    const st = status(q.section);
    if (st.streak === 10) return line('streak10');
    if (st.streak === 5) return line('streak5');
    return line('right');
  }

  function celebrate(id) {
    const s = sectionById(id);
    const st = status(id);
    const nxt = nextAfter(id);
    const mLine = line('mastered');
    el.head.querySelectorAll('.sign-cells li')[sections().indexOf(s)]?.classList.add('is-new');
    fx.chamberComplete({
      number: String(sections().indexOf(s) + 1).padStart(2, '0'),
      title: esc(s.title), line: esc(mLine), next: nxt ? esc(nxt.title) : null,
    }).then(() => { if (root.isConnected && answered) advance(); });
    el.card.insertAdjacentHTML('beforeend', `<div class="mastered" role="status">
      <p class="mastered-kicker">Chamber complete</p>
      <h2>${esc(s.title)}</h2>
      <p class="proctor"><span class="proctor-name">Proctor</span>${esc(mLine)}</p>
      <p>${st.answered} answered, ${st.rightRecent} of your last ${RULES.window} right, every question type covered. This chamber will reopen now and then for recall tests.</p>
      ${nxt ? `<p>Next chamber: <strong>${esc(nxt.title)}</strong> (sheet ${nxt.sheet.join(' & ')}).</p>` : '<p>That was the last chamber.</p>'}
    </div>`);
    const btn = el.card.querySelector('[data-next]');
    if (btn && nxt) btn.innerHTML = `${esc(TEXT.proceed(nxt.title))} <kbd>Enter</kbd>`;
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
  // Progress loaded for a username: start again from that subject's current chamber.
  document.addEventListener('ma230:progress', function reload() {
    if (!root.isConnected) return document.removeEventListener('ma230:progress', reload);
    shownXp = null;
    next();
  });
  next();
}
