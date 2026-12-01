// Save progress under a username on the server. No password: the name is the key.
import { onSave, exportState, importState, hasProgress } from './engine.js';

const USER_KEY = 'ma230-review:user';
const NAME = /^[a-z0-9_-]{1,32}$/;
let user = localStorage.getItem(USER_KEY) || null;
let timer = 0;
let status = user ? 'idle' : 'off'; // off | idle | saving | saved | error
const subs = new Set();

const emit = () => subs.forEach((fn) => fn({ user, status }));
export const subscribe = (fn) => { subs.add(fn); fn({ user, status }); return () => subs.delete(fn); };
export const currentUser = () => user;
export const normalize = (s) => String(s).trim().toLowerCase().replace(/\s+/g, '-');
export const validName = (s) => NAME.test(s);

const api = (name) => `/api/progress/${encodeURIComponent(name)}`;

async function upload(keepalive = false) {
  if (!user) return;
  status = 'saving'; emit();
  try {
    const res = await fetch(api(user), { method: 'PUT', body: JSON.stringify(exportState()), headers: { 'content-type': 'application/json' }, keepalive });
    status = res.ok ? 'saved' : 'error';
  } catch { status = 'error'; }
  emit();
}

onSave(() => {
  if (!user) return;
  clearTimeout(timer);
  timer = setTimeout(() => upload(), 1200);
});
addEventListener('pagehide', () => { if (user && timer) { clearTimeout(timer); timer = 0; upload(true); } });

/**
 * Switch to a username. If that name has saved progress, load it (replacing what's on this device).
 * If it's new, this device's progress becomes its first save. Returns 'loaded' | 'created'.
 */
export async function signIn(raw) {
  const name = normalize(raw);
  if (!validName(name)) throw new Error('Use 1 to 32 letters, digits, - or _.');
  status = 'saving'; emit();
  const res = await fetch(api(name), { headers: { accept: 'application/json' } });
  if (!res.ok) { status = 'error'; emit(); throw new Error('The save server did not answer. Try again.'); }
  const { progress } = await res.json();
  user = name;
  localStorage.setItem(USER_KEY, name);
  if (progress) {
    importState(progress);
    status = 'saved'; emit();
    return 'loaded';
  }
  await upload();
  return 'created';
}

export function signOut() {
  user = null; status = 'off';
  localStorage.removeItem(USER_KEY);
  emit();
}

/** On page load: if a name is set and the server copy is newer, use it. */
export async function pull() {
  if (!user) return;
  try {
    const res = await fetch(api(user));
    if (!res.ok) return;
    const { progress } = await res.json();
    const local = exportState();
    if (progress && (progress.updated || 0) > (local.updated || 0)) importState(progress);
    else if (!progress || (local.updated || 0) > (progress.updated || 0)) { if (hasProgress()) upload(); }
    status = 'saved'; emit();
  } catch { status = 'error'; emit(); }
}
