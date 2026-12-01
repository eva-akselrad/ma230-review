// Entry point: start Stage Menu and mount whichever view the current page has.
import { mountQuiz } from './ui/quiz.js';
import { mountSections, renderMarkdown } from './ui/pages.js';
import { mountAccount } from './ui/account.js';
import { pull } from './core/sync.js';

let pulled = null;

async function mount(stage) {
  // Pick up progress saved from another device before showing anything that depends on it.
  pulled ||= Promise.race([pull(), new Promise((r) => setTimeout(r, 2500))]);
  await pulled;
  stage.querySelectorAll('[data-account]').forEach(mountAccount);
  const view = stage.querySelector('[data-view]');
  if (view && !view.dataset.mounted) {
    view.dataset.mounted = '1';
    const kind = view.dataset.view;
    if (kind === 'quiz') mountQuiz(view);
    else if (kind === 'sections') mountSections(view);
  }
  renderMarkdown(stage);
}

function start() {
  if (window.StageMenu) window.StageMenu.init({ onPage: (stage) => { mount(stage); } });
  else mount(document.body);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
