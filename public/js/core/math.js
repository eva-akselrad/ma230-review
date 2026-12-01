// Turns "text with $inline$ and $$display$$ math" into HTML using KaTeX.
import katex from '../../vendor/katex/katex.mjs';

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function renderTex(t, display) {
  try {
    return katex.renderToString(t, { displayMode: display, throwOnError: false, strict: false, output: 'html' });
  } catch {
    return `<code>${esc(t)}</code>`;
  }
}

/** Inline formatting for prose: **bold**, *italic*, `code`. */
function prose(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>')
    .replace(/`(.+?)`/g, '<code>$1</code>');
}

/** One line/paragraph of mixed text and math. */
export function md(src, { big = false } = {}) {
  if (src == null) return '';
  const out = [];
  const re = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;
  let last = 0, m;
  while ((m = re.exec(src))) {
    out.push(prose(src.slice(last, m.index)));
    // Inline Σ / Π read better with limits above and below.
    out.push(m[1] != null ? renderTex(m[1], true) : renderTex(big || /\\(sum|prod)\b/.test(m[2]) ? `\\displaystyle ${m[2]}` : m[2], false));
    last = re.lastIndex;
  }
  out.push(prose(src.slice(last)));
  return out.join('');
}

/** Multi-paragraph text: blank lines split paragraphs, lines starting "- " become a list. */
export function block(src) {
  if (!src) return '';
  return String(src).trim().split(/\n\s*\n/).map((para) => {
    const lines = para.split('\n');
    if (lines.every((l) => /^\s*- /.test(l))) {
      return `<ul>${lines.map((l) => `<li>${md(l.replace(/^\s*- /, ''))}</li>`).join('')}</ul>`;
    }
    return `<p>${lines.map(md).join('<br>')}</p>`;
  }).join('');
}

export const tex = (t) => renderTex(t, false);
export { esc };
