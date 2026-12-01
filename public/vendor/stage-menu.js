/*!
 * Stage Menu — the page tilts back in 3D and the menu slides in beside it.
 * Optional in-place page transitions: links slide the next page up over the old one,
 * and from the open menu the next page flies into the tilted slot.
 * by Eva Akselrad · Ownstage Event Solutions
 *
 * No dependencies. Include stage-menu.css and this file, add a menu, done.
 * Auto-starts on load; add data-sm-manual to <html> to start it yourself with StageMenu.init({...}).
 */
(() => {
  'use strict';

  const DEFAULTS = {
    stage: '.sm-stage',          // the element that holds the whole page (created for you if missing)
    menu: '.sm-menu',            // the menu panel
    toggle: '[data-sm-open]',    // anything that opens the menu (delegated, so it can live in a swapped header)
    close: '[data-sm-close]',    // anything inside the menu that closes it
    exclude: '[data-sm-exclude]',// elements to keep OUTSIDE the stage when auto-wrapping (e.g. fixed bars)
    transitions: true,           // swap same-origin pages in place with 3D transitions
    prefetch: true,              // fetch pages on hover/touch so transitions start instantly
    linkFilter: null,            // (url, anchor) => false to let a link load normally
    onPage: null,                // (stageEl, { initial }) => {} run your page scripts after each swap
    duration: 600,               // menu open/close, ms (match --sm-duration)
  };

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  // Two frames so the start state paints; timer fallback for background tabs.
  const frame2 = () => new Promise((r) => { let d = false; const f = () => { if (!d) { d = true; r(); } }; requestAnimationFrame(() => requestAnimationFrame(f)); setTimeout(f, 60); });
  const emit = (name, detail) => document.dispatchEvent(new CustomEvent(`stagemenu:${name}`, { detail }));

  let api = null;

  function init(options = {}) {
    if (api) return api;
    const o = { ...DEFAULTS, ...options };
    const menu = document.querySelector(o.menu);
    if (!menu) { console.warn('[StageMenu] no menu found for', o.menu); return null; }

    /* ---------- Stage: wrap the page if the site didn't ---------- */
    let persp = document.querySelector('.sm-persp');
    if (!document.querySelector(o.stage)) {
      persp = document.createElement('div');
      persp.className = 'sm-persp';
      const stage = document.createElement('div');
      stage.className = o.stage.replace(/^\./, '');
      [...document.body.childNodes].forEach((n) => {
        if (n === menu || (n.nodeType === 1 && (/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(n.tagName) || n.matches(o.exclude)))) return;
        stage.appendChild(n);
      });
      persp.appendChild(stage);
      document.body.prepend(persp);
    } else if (!persp) {
      persp = document.querySelector(o.stage).parentElement;
      persp.classList.add('sm-persp');
    }
    if (menu.parentElement !== document.body) document.body.appendChild(menu);
    const stageEl = () => persp.querySelector(`:scope > ${o.stage}:not(.is-leaving):not(.is-dropping)`) || persp.querySelector(o.stage);

    // Page-level <style> blocks belong to this page; transitions swap them per page.
    document.head.querySelectorAll('style').forEach((st) => st.setAttribute('data-sm-page', ''));
    root.classList.add('sm-ready');
    if (reduce) root.classList.add('sm-reduce');
    menu.setAttribute('aria-hidden', 'true');
    if (!menu.id) menu.id = 'sm-menu';
    const focusables = () => [...menu.querySelectorAll('a[href], button:not([disabled]), input, select, textarea')].filter((el) => !el.hidden);
    focusables().forEach((el) => el.setAttribute('tabindex', '-1'));
    menu.querySelectorAll('.sm-links > li').forEach((li, i) => li.style.setProperty('--i', i));
    const toggles = () => [...document.querySelectorAll(o.toggle)];
    toggles().forEach((t) => { t.setAttribute('aria-controls', menu.id); t.setAttribute('aria-expanded', 'false'); });

    /* ---------- Menu ---------- */
    let savedY = 0, isOpen = false, busy = false, closing = 0;
    const D = reduce ? 0 : o.duration;

    function open() {
      if (isOpen || busy) return;
      isOpen = true;
      clearTimeout(closing);
      savedY = window.scrollY;
      const stage = stageEl();
      // Freeze the page where it is, then tilt it around the middle of the viewport.
      stage.style.top = `${-savedY}px`;
      stage.style.setProperty('--sm-origin-y', `${savedY + innerHeight / 2}px`);
      root.classList.add('sm-lock');
      frame2().then(() => isOpen && root.classList.add('sm-open'));
      stage.inert = true;
      menu.setAttribute('aria-hidden', 'false');
      toggles().forEach((t) => t.setAttribute('aria-expanded', 'true'));
      focusables().forEach((el) => el.removeAttribute('tabindex'));
      setTimeout(() => menu.querySelector('.sm-links a, a[href]')?.focus({ preventScroll: true }), reduce ? 0 : 350);
      if (o.transitions && o.prefetch) menu.querySelectorAll('a[href]').forEach(prefetch);
      emit('open');
    }

    // Resolves once the page is flat and scrollable again.
    function close({ restoreFocus = true, scrollTo = null } = {}) {
      return new Promise((done) => {
        if (!isOpen) return done();
        isOpen = false;
        root.classList.remove('sm-open');
        stageEl().inert = false;
        menu.setAttribute('aria-hidden', 'true');
        toggles().forEach((t) => t.setAttribute('aria-expanded', 'false'));
        focusables().forEach((el) => el.setAttribute('tabindex', '-1'));
        closing = setTimeout(() => {
          root.classList.remove('sm-lock');
          const stage = stageEl();
          stage.style.top = '';
          stage.style.removeProperty('--sm-origin-y');
          window.scrollTo({ top: scrollTo ?? savedY, behavior: 'instant' });
          if (restoreFocus) toggles()[0]?.focus({ preventScroll: true });
          emit('close');
          done();
        }, D);
      });
    }

    document.addEventListener('click', (e) => {
      if (e.target.closest?.(o.toggle)) { e.preventDefault(); isOpen ? close() : open(); }
      else if (e.target.closest?.(o.close) && menu.contains(e.target)) { e.preventDefault(); close(); }
    });
    // Clicking the tilted page closes the menu.
    persp.addEventListener('click', (e) => {
      if (busy) { e.preventDefault(); e.stopPropagation(); return; }
      if (isOpen && !e.target.closest(o.toggle)) { e.preventDefault(); e.stopPropagation(); close(); }
    }, true);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !busy) close(); });
    // Keep Tab inside the open menu.
    menu.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const f = focusables();
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    });
    // Same-page anchors in the menu: close first so the scroll lands in the right place.
    menu.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a) return;
      const u = new URL(a.href, location.href);
      if (u.origin === location.origin && norm(u.pathname) === norm(location.pathname) && u.search === location.search && u.hash) {
        e.preventDefault();
        close({ restoreFocus: false }).then(() => (location.hash = u.hash));
      }
    });

    // One canonical form per page: /a, /a/, /a/index.html and /a.html (clean URLs) all count as the same page.
    const norm = (path) => path.replace(/\/index\.html?$/, '/').replace(/\.html?$/, '').replace(/\/+$/, '') || '/';

    const markCurrent = (path) => menu.querySelectorAll('a[href]').forEach((a) => {
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.hash) return a.removeAttribute('aria-current');
      // Home/index links match exactly; section links (/services) also match pages under them (/services/x).
      const isIndex = /\/(index\.html?)?$/.test(u.pathname);
      const p = norm(u.pathname);
      const here = norm(path);
      if (p === here || (!isIndex && here.startsWith(p + '/'))) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    markCurrent(location.pathname);

    /* ---------- Page transitions ---------- */
    const keyOf = (u) => norm(u.pathname) + u.search;
    let currentKey = keyOf(location);
    const cache = new Map();

    function eligible(a) {
      if (!o.transitions || !a || !a.href || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.hasAttribute('data-sm-reload')) return null;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || !/^https?:$/.test(u.protocol)) return null;
      if (/\.(?!html?$)[a-z0-9]{2,5}$/i.test(u.pathname)) return null; // files, not pages
      if (keyOf(u) === currentKey && u.hash) return null;            // same-page anchor
      if (o.linkFilter && o.linkFilter(u, a) === false) return null;
      return u;
    }

    function pageHtml(doc) {
      const st = doc.querySelector(o.stage);
      if (st) return st.innerHTML;
      // Site without stage markup: rebuild what auto-wrap would have produced.
      const m = doc.querySelector(o.menu);
      return [...doc.body.childNodes].filter((n) => n !== m && !(n.nodeType === 1 && (/^(SCRIPT|STYLE|TEMPLATE|NOSCRIPT)$/.test(n.tagName) || n.matches(o.exclude))))
        .map((n) => (n.nodeType === 1 ? n.outerHTML : n.nodeType === 3 ? n.textContent : '')).join('');
    }

    function load(u) {
      const k = keyOf(u);
      const hit = cache.get(k);
      if (hit && Date.now() - hit.t < 300e3) return hit.p;
      const p = fetch(u.pathname + u.search, { credentials: 'same-origin', headers: { Accept: 'text/html' } })
        .then(async (res) => {
          if (!res.ok || !(res.headers.get('Content-Type') || '').includes('text/html')) return null;
          const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
          return {
            url: new URL(res.url || u.href, location.href),
            title: doc.title,
            styles: [...doc.querySelectorAll('link[rel="stylesheet"]')].map((l) => new URL(l.getAttribute('href'), res.url || u.href).href),
            inline: [...doc.head.querySelectorAll('style')].map((s) => s.textContent),
            html: pageHtml(doc),
          };
        })
        .catch(() => null);
      cache.set(k, { t: Date.now(), p });
      p.then((r) => { if (!r) cache.delete(k); });
      return p;
    }
    function prefetch(a) { const u = eligible(a); if (u && keyOf(u) !== currentKey) load(u); }

    async function go(u, { back = false, push = true, scroll = 0 } = {}) {
      if (busy) return;
      const fromMenu = isOpen;
      if (keyOf(u) === currentKey && push) { if (fromMenu) close(); else window.scrollTo({ top: 0, behavior: reduce ? 'instant' : 'smooth' }); return; }
      busy = true;
      root.classList.add('sm-busy');
      const page = await load(u);
      if (!page) { location.href = u.href; return; }
      if (push) {
        history.replaceState({ ...(history.state || {}), smScroll: fromMenu ? savedY : window.scrollY }, '');
        history.pushState({ smScroll: 0 }, '', page.url.pathname + page.url.search + u.hash);
      }
      try { await swap(page, { fromMenu, back, scroll: push ? 0 : scroll, hash: u.hash }); }
      catch (err) { console.error(err); location.reload(); return; }
      busy = false;
      root.classList.remove('sm-busy');
    }

    async function swap(page, { fromMenu, back, scroll, hash }) {
      const old = stageEl();
      // Give the next page exactly its own styles: load new stylesheets, switch off ones it doesn't use,
      // and replace page-level <style> blocks. (Old styles go when the old page is gone, below.)
      const want = new Set(page.styles);
      const links = [...document.querySelectorAll('link[rel="stylesheet"]')];
      const have = new Set(links.map((l) => l.href));
      await Promise.all(page.styles.filter((h) => !have.has(h)).map((h) => new Promise((r) => {
        const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = h; l.onload = l.onerror = r; document.head.append(l);
      })));
      links.forEach((l) => { if (want.has(l.href)) l.disabled = false; });
      const oldInline = [...document.head.querySelectorAll('style[data-sm-page]')];
      page.inline.forEach((css) => { const s = document.createElement('style'); s.setAttribute('data-sm-page', ''); s.textContent = css; document.head.append(s); });
      const dropOldStyles = () => {
        oldInline.forEach((s) => s.remove());
        links.forEach((l) => { if (!want.has(l.href)) l.disabled = true; });
      };

      const next = document.createElement('div');
      next.className = old.className.replace(/\bis-\S+/g, '').trim();
      next.innerHTML = page.html;
      next.inert = true;
      document.title = page.title;
      currentKey = keyOf(page.url);
      markCurrent(page.url.pathname);
      const T = reduce ? 0 : fromMenu ? 820 : 700;

      if (fromMenu) {
        // Old page is tilted; the new one flies up into the same slot, then the menu closes.
        next.style.top = `${-scroll}px`;
        next.style.setProperty('--sm-origin-y', `${scroll + innerHeight / 2}px`);
        next.classList.add('is-entering', 'is-flying');
        persp.append(next);
        o.onPage?.(next, { initial: false });
        await frame2();
        next.classList.remove('is-entering');
        old.classList.add('is-leaving');
        await wait(T);
        old.remove();
        dropOldStyles();
        next.classList.remove('is-flying');
        await close({ restoreFocus: false, scrollTo: hash ? 0 : scroll });
      } else {
        // Card stack: new page slides up over the old one (Back: the old page drops away).
        const y = window.scrollY;
        old.style.top = `${-y}px`;
        old.style.setProperty('--sm-origin-y', `${y + innerHeight / 2}px`);
        next.style.top = `${-scroll}px`;
        next.style.setProperty('--sm-origin-y', `${scroll + innerHeight / 2}px`);
        root.classList.add('sm-nav');
        if (back) { next.classList.add('is-under'); persp.insertBefore(next, old); }
        else { next.classList.add('is-entering'); persp.append(next); }
        o.onPage?.(next, { initial: false });
        await frame2();
        if (back) { next.classList.remove('is-under'); old.classList.add('is-dropping'); }
        else { next.classList.remove('is-entering'); old.classList.add('is-leaving'); }
        await wait(T);
        old.remove();
        dropOldStyles();
        root.classList.remove('sm-nav');
        next.style.top = '';
        next.style.removeProperty('--sm-origin-y');
        window.scrollTo({ top: hash ? 0 : scroll, behavior: 'instant' });
      }

      next.inert = false;
      if (hash) { try { document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: 'instant' }); } catch {} }
      // Accessibility: announce the page and move focus to its heading.
      live.textContent = page.title;
      const h1 = next.querySelector('h1');
      if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
      emit('page', { url: page.url.href, stage: next });
    }

    const live = document.createElement('div');
    live.className = 'sm-sr';
    live.setAttribute('aria-live', 'polite');
    document.body.append(live);

    if (o.transitions && window.fetch && history.pushState && window.DOMParser) {
      history.scrollRestoration = 'manual';
      document.addEventListener('click', (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const u = eligible(e.target.closest?.('a[href]'));
        if (!u) return;
        e.preventDefault();
        go(u);
      });
      addEventListener('popstate', (e) => {
        const u = new URL(location.href);
        if (keyOf(u) === currentKey || busy) return;
        go(u, { back: true, push: false, scroll: e.state?.smScroll || 0 });
      });
      let saveT = 0;
      addEventListener('scroll', () => {
        clearTimeout(saveT);
        saveT = setTimeout(() => { if (!busy && !isOpen) history.replaceState({ ...(history.state || {}), smScroll: window.scrollY }, ''); }, 150);
      }, { passive: true });
      if (o.prefetch && !navigator.connection?.saveData) {
        let hoverT = 0;
        document.addEventListener('pointerover', (e) => {
          if (e.pointerType === 'touch') return;
          const a = e.target.closest?.('a[href]');
          if (!a) return;
          clearTimeout(hoverT);
          hoverT = setTimeout(() => prefetch(a), 65);
        }, { passive: true });
        document.addEventListener('touchstart', (e) => prefetch(e.target.closest?.('a[href]')), { passive: true });
      }
    }

    o.onPage?.(stageEl(), { initial: true });
    api = { open, close, toggle: () => (isOpen ? close() : open()), isOpen: () => isOpen, go: (href) => go(new URL(href, location.href)) };
    return api;
  }

  window.StageMenu = { init, get instance() { return api; } };
  const auto = () => { if (!root.hasAttribute('data-sm-manual')) init(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();
})();
