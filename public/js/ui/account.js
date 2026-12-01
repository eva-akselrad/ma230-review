// "Subject name" box: save progress under a username. No password, by design.
import { esc } from '../core/math.js';
import { subscribe, signIn, signOut, currentUser } from '../core/sync.js';

const STATUS = {
  idle: 'Checking the records…',
  saving: 'Saving…',
  saved: 'Progress saved.',
  error: 'Could not reach the save server. Progress is still kept on this device.',
};

export function mountAccount(el) {
  let note = '';
  let editing = false;

  function render({ user, status }) {
    if (!el.isConnected) return false;
    if (!user || editing) {
      el.innerHTML = `
        <form class="account-form" data-form>
          <label for="acct-name">Subject name</label>
          <div class="account-row">
            <input id="acct-name" name="name" autocomplete="username" autocapitalize="off" spellcheck="false" maxlength="32" placeholder="Like eva" value="${esc(user || '')}">
            <button class="btn btn-primary" type="submit">${user ? 'Switch' : 'Save my progress'}</button>
            ${user ? '<button class="btn btn-quiet" type="button" data-cancel>Cancel</button>' : ''}
          </div>
          <p class="account-note">${esc(note || 'Pick a name to keep your progress on any device. There is no password. The facility trusts you, which is its first mistake. Anyone who types the same name gets the same progress.')}</p>
        </form>`;
      el.querySelector('[data-form]').addEventListener('submit', async (e) => {
        e.preventDefault();
        const val = e.target.name.value;
        try {
          const r = await signIn(val);
          editing = false;
          note = r === 'loaded' ? `Welcome back. Records for "${currentUser()}" retrieved.` : `New subject registered. Your progress is now filed under "${currentUser()}".`;
        } catch (err) { note = err.message; }
        render({ user: currentUser(), status: 'saved' });
      });
      el.querySelector('[data-cancel]')?.addEventListener('click', () => { editing = false; note = ''; render({ user, status }); });
      return true;
    }
    el.innerHTML = `
      <div class="account-on">
        <p>Testing as <b>${esc(user)}</b><span class="account-status${status === 'error' ? ' is-error' : ''}">${esc(note || STATUS[status] || '')}</span></p>
        <div class="account-actions">
          <button type="button" class="link-btn" data-switch>Switch subject</button>
          <button type="button" class="link-btn" data-out>Stop saving</button>
        </div>
      </div>`;
    note = '';
    el.querySelector('[data-switch]').addEventListener('click', () => { editing = true; render({ user, status }); el.querySelector('input')?.focus(); });
    el.querySelector('[data-out]').addEventListener('click', () => { signOut(); note = 'Saving stopped. Progress stays on this device.'; });
    return true;
  }

  const off = subscribe((s) => { if (render(s) === false) off(); });
}
