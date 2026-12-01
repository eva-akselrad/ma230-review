// Celebration effects: particle bursts, chimes that climb with your streak, and the chamber-complete moment.
// Everything is appended to <body> (outside Stage Menu's 3D stage) so position: fixed works.

const PREF_KEY = 'ma230-review:fx';
const prefs = (() => { try { return { sound: true, ...JSON.parse(localStorage.getItem(PREF_KEY) || '{}') }; } catch { return { sound: true }; } })();
const savePrefs = () => { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch {} };
export const soundOn = () => prefs.sound;
export function toggleSound() { prefs.sound = !prefs.sound; savePrefs(); if (prefs.sound) chime(0); return prefs.sound; }

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const BLUE = '#1c68c9', ORANGE = '#e36d12', LIGHT_BLUE = '#8fbcf0', INK = '#16191c', WHITE = '#ffffff';

/* ---------- Particles ---------- */
let canvas, ctx, parts = [], raf = 0;
function ensureCanvas() {
  if (canvas?.isConnected) return;
  canvas = document.createElement('canvas');
  canvas.className = 'fx-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  ctx = canvas.getContext('2d');
  const size = () => { const d = devicePixelRatio || 1; canvas.width = innerWidth * d; canvas.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener('resize', size);
}
function tick() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter((p) => p.life > 0);
  for (const p of parts) {
    p.vy += p.g; p.vx *= p.drag; p.vy *= p.drag;
    p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= 1;
    ctx.save();
    ctx.globalAlpha = Math.min(1, p.life / 25);
    ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.fillStyle = p.color;
    if (p.shape === 'ring') { ctx.strokeStyle = p.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, p.s, 0, Math.PI * 2); ctx.stroke(); }
    else ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
    ctx.restore();
  }
  raf = parts.length ? requestAnimationFrame(tick) : 0;
  if (!raf) ctx.clearRect(0, 0, innerWidth, innerHeight);
}
export function burst(x, y, { count = 26, colors = [BLUE, LIGHT_BLUE, INK], power = 7, up = 0.35, g = 0.22, life = 70, spread = Math.PI * 2 } = {}) {
  if (reduce) return;
  ensureCanvas();
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * spread;
    const v = power * (0.45 + Math.random() * 0.75);
    parts.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - power * up, g, drag: 0.985,
      rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, s: 6 + Math.random() * 7,
      color: colors[i % colors.length], life: life + Math.random() * 30, shape: 'rect',
    });
  }
  if (!raf) raf = requestAnimationFrame(tick);
}
function rain(count = 140) {
  if (reduce) return;
  ensureCanvas();
  const colors = [BLUE, ORANGE, LIGHT_BLUE, '#f6b27a', INK, WHITE];
  for (let i = 0; i < count; i++) {
    parts.push({
      x: Math.random() * innerWidth, y: -20 - Math.random() * innerHeight * 0.6,
      vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, g: 0.05, drag: 0.995,
      rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, s: 8 + Math.random() * 8,
      color: colors[i % colors.length], life: 200 + Math.random() * 80, shape: 'rect',
    });
  }
  if (!raf) raf = requestAnimationFrame(tick);
}

/* ---------- Sound ---------- */
let audio;
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]; // major pentatonic, climbing
function note(freq, at, dur = 0.18, type = 'triangle', vol = 0.12) {
  const o = audio.createOscillator(), g = audio.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(audio.destination);
  o.start(at); o.stop(at + dur + 0.02);
}
function ready() {
  if (!prefs.sound) return false;
  try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); } catch { return false; }
  if (audio.state === 'suspended') audio.resume();
  return true;
}
const hz = (semi) => 523.25 * 2 ** (semi / 12); // from C5
/** Two-note chime; each step of the streak raises it. */
export function chime(streak = 1) {
  if (!ready()) return;
  const step = SCALE[Math.min(Math.max(streak - 1, 0), SCALE.length - 2)];
  const t = audio.currentTime;
  note(hz(step), t);
  note(hz(step + 7), t + 0.08, 0.26);
}
export function bonk() {
  if (!ready()) return;
  const t = audio.currentTime;
  note(196, t, 0.16, 'sine', 0.08);
  note(174.6, t + 0.09, 0.22, 'sine', 0.07);
}
function fanfare() {
  if (!ready()) return;
  const t = audio.currentTime;
  [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => note(hz(s), t + i * 0.075, 0.35, 'triangle', 0.1));
  [12, 16, 19].forEach((s) => note(hz(s), t + 0.6, 0.9, 'sine', 0.06));
}

/* ---------- Moments ---------- */
const centerOf = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

/** A correct answer. `from` is the element to burst out of. */
export function correct(from, streak) {
  chime(streak);
  if (!from) return;
  const [x, y] = centerOf(from);
  const milestone = streak > 0 && (streak === 3 || streak % 5 === 0);
  burst(x, y, milestone
    ? { count: 60, power: 10, colors: [BLUE, ORANGE, LIGHT_BLUE, INK] }
    : { count: 22 + Math.min(streak, 10) * 2, power: 6 + Math.min(streak, 10) * 0.35 });
  if (milestone) streakBanner(streak);
}

export function wrong() { bonk(); }

function streakBanner(n) {
  const b = document.createElement('div');
  b.className = 'fx-streak';
  b.setAttribute('aria-hidden', 'true');
  b.innerHTML = `<b>${n}</b><span>in a row</span>`;
  document.body.append(b);
  setTimeout(() => b.remove(), 1700);
}

/** Full-screen chamber-complete moment. Resolves when dismissed. */
export function chamberComplete({ number, title, line, next }) {
  return new Promise((resolve) => {
    fanfare();
    const o = document.createElement('div');
    o.className = 'fx-complete';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-modal', 'true');
    o.setAttribute('aria-label', `Chamber ${number} complete`);
    o.innerHTML = `
      <div class="fx-portal fx-portal-blue" aria-hidden="true"></div>
      <div class="fx-portal fx-portal-orange" aria-hidden="true"></div>
      <div class="fx-card">
        <p class="fx-kicker">Test chamber ${number}</p>
        <p class="fx-stamp">Complete</p>
        <h2>${title}</h2>
        <p class="fx-line"><span class="proctor-name">Proctor</span>${line}</p>
        <button type="button" class="btn btn-primary" data-go>${next ? `Proceed to ${next}` : 'Back to testing'} <kbd>Enter</kbd></button>
      </div>`;
    document.body.append(o);
    requestAnimationFrame(() => o.classList.add('is-in'));
    setTimeout(() => rain(), reduce ? 0 : 450);
    const btn = o.querySelector('[data-go]');
    setTimeout(() => btn.focus({ preventScroll: true }), 50);
    const close = () => {
      document.removeEventListener('keydown', onKey, true);
      o.classList.remove('is-in'); o.classList.add('is-out');
      setTimeout(() => o.remove(), reduce ? 0 : 350);
      resolve();
    };
    const onKey = (e) => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
    document.addEventListener('keydown', onKey, true);
    btn.addEventListener('click', close);
  });
}
