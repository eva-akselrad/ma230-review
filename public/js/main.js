// Entry point: start Stage Menu and mount whichever view the current page has.
import { mountQuiz } from './ui/quiz.js';
import { mountSections, renderMarkdown } from './ui/pages.js';

function mount(stage) {
  const view = stage.querySelector('[data-view]');
  if (!view || view.dataset.mounted) return;
  view.dataset.mounted = '1';
  const kind = view.dataset.view;
  if (kind === 'quiz') mountQuiz(view);
  else if (kind === 'sections') mountSections(view);
  renderMarkdown(stage);
}

function start() {
  if (window.StageMenu) {
    window.StageMenu.init({
      onPage: (stage) => mount(stage),
      // The practice page reads ?s= on load, so let those links swap in place too.
    });
  } else {
    mount(document.body);
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
