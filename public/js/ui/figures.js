// SVG figures: Venn diagrams (static or clickable) and arrow diagrams for functions.
const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

const CIRCLES = {
  2: [{ x: 150, y: 125, r: 78, n: 'A', lx: 92, ly: 50 }, { x: 250, y: 125, r: 78, n: 'B', lx: 308, ly: 50 }],
  3: [{ x: 160, y: 108, r: 72, n: 'A', lx: 92, ly: 40 }, { x: 240, y: 108, r: 72, n: 'B', lx: 308, ly: 40 }, { x: 200, y: 172, r: 72, n: 'C', lx: 200, ly: 262 }],
};
const BOX = { x: 14, y: 12, w: 372, h: 256 };

/** Which region (bitmask of sets) a point is in. */
function regionAt(n, px, py) {
  let r = 0;
  CIRCLES[n].forEach((c, i) => { if ((px - c.x) ** 2 + (py - c.y) ** 2 <= c.r * c.r) r |= 1 << i; });
  return r;
}

function regionGroup(n, r, id, cls) {
  // Intersection of included circles via nested clip-paths; excluded circles cut out by a mask.
  const inc = CIRCLES[n].map((c, i) => (r & (1 << i) ? i : -1)).filter((i) => i >= 0);
  const exc = CIRCLES[n].map((c, i) => (r & (1 << i) ? -1 : i)).filter((i) => i >= 0);
  let inner = `<rect class="${cls}" x="${BOX.x}" y="${BOX.y}" width="${BOX.w}" height="${BOX.h}" mask="url(#${id}-m${r})"/>`;
  for (const i of inc) inner = `<g clip-path="url(#${id}-c${i})">${inner}</g>`;
  const mask = `<mask id="${id}-m${r}" maskUnits="userSpaceOnUse" x="0" y="0" width="400" height="280"><rect x="0" y="0" width="400" height="280" fill="#fff"/>${exc.map((i) => { const c = CIRCLES[n][i]; return `<circle cx="${c.x}" cy="${c.y}" r="${c.r}" fill="#000"/>`; }).join('')}</mask>`;
  return { mask, inner: `<g data-region="${r}">${inner}</g>` };
}

export function vennSVG(n, mask, { interactive = false, label = 'Venn diagram' } = {}) {
  const id = `v${++uid}`;
  const defs = CIRCLES[n].map((c, i) => `<clipPath id="${id}-c${i}"><circle cx="${c.x}" cy="${c.y}" r="${c.r}"/></clipPath>`).join('');
  const regs = Array.from({ length: 1 << n }, (_, r) => regionGroup(n, r, id, 'venn-fill'));
  const svg = `<svg class="venn${interactive ? ' is-interactive' : ''}" viewBox="0 0 400 280" role="img" aria-label="${label}">
    <defs>${defs}${regs.map((g) => g.mask).join('')}</defs>
    <g class="venn-regions">${regs.map((g, r) => g.inner.replace('<g data-region', `<g class="venn-region${mask & (1 << r) ? ' is-on' : ''}" data-region`)).join('')}</g>
    <rect class="venn-box" x="${BOX.x}" y="${BOX.y}" width="${BOX.w}" height="${BOX.h}" rx="10"/>
    ${CIRCLES[n].map((c) => `<circle class="venn-ring" cx="${c.x}" cy="${c.y}" r="${c.r}"/>`).join('')}
    ${CIRCLES[n].map((c) => `<text class="venn-label" x="${c.lx}" y="${c.ly}">${c.n}</text>`).join('')}
    <text class="venn-u" x="${BOX.x + 12}" y="${BOX.y + BOX.h - 12}">U</text>
  </svg>`;
  return svg;
}

/** Make a Venn SVG inside `host` clickable. onChange(mask) after each toggle. */
export function bindVenn(host, n, getMask, setMask) {
  const svg = host.querySelector('svg.venn');
  const pt = (e) => {
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    const m = svg.getScreenCTM(); if (!m) return null;
    const q = p.matrixTransform(m.inverse());
    if (q.x < BOX.x || q.x > BOX.x + BOX.w || q.y < BOX.y || q.y > BOX.y + BOX.h) return null;
    return regionAt(n, q.x, q.y);
  };
  const paint = () => svg.querySelectorAll('.venn-region').forEach((g) => g.classList.toggle('is-on', !!(getMask() & (1 << +g.dataset.region))));
  svg.addEventListener('click', (e) => {
    const r = pt(e); if (r == null || svg.classList.contains('is-locked')) return;
    setMask(getMask() ^ (1 << r)); paint();
  });
  svg.addEventListener('pointermove', (e) => {
    const r = pt(e);
    svg.querySelectorAll('.venn-region').forEach((g) => g.classList.toggle('is-hover', r != null && +g.dataset.region === r));
  });
  svg.addEventListener('pointerleave', () => svg.querySelectorAll('.venn-region').forEach((g) => g.classList.remove('is-hover')));
  return paint;
}

/** Arrow diagram for f: X -> Y. */
export function arrowsSVG({ X, Y, f }) {
  const rows = Math.max(X.length, Y.length);
  const H = 40 + rows * 44;
  const yAt = (i, len) => 20 + (H - 40) * ((i + 0.5) / len);
  const lx = 90, rx = 310;
  const id = `a${++uid}`;
  const arrows = X.map((x, i) => {
    const j = Y.indexOf(f[x]);
    const y1 = yAt(i, X.length), y2 = yAt(j, Y.length);
    return `<line class="arrow" x1="${lx + 14}" y1="${y1}" x2="${rx - 15}" y2="${y2}" marker-end="url(#${id}-h)"/>`;
  }).join('');
  return `<svg class="arrows" viewBox="0 0 400 ${H + 24}" role="img" aria-label="Arrow diagram of f">
    <defs><marker id="${id}-h" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" class="arrow-head"/></marker></defs>
    <ellipse class="arrows-set" cx="${lx}" cy="${H / 2}" rx="44" ry="${H / 2 - 4}"/>
    <ellipse class="arrows-set" cx="${rx}" cy="${H / 2}" rx="44" ry="${H / 2 - 4}"/>
    <text class="arrows-name" x="${lx}" y="${H + 18}">X</text><text class="arrows-name" x="${rx}" y="${H + 18}">Y</text>
    ${arrows}
    ${X.map((x, i) => `<circle class="dot" cx="${lx + 10}" cy="${yAt(i, X.length)}" r="3.5"/><text class="arrows-el" x="${lx - 8}" y="${yAt(i, X.length) + 5}" text-anchor="end">${x}</text>`).join('')}
    ${Y.map((y, j) => `<circle class="dot" cx="${rx - 10}" cy="${yAt(j, Y.length)}" r="3.5"/><text class="arrows-el" x="${rx + 8}" y="${yAt(j, Y.length) + 5}">${y}</text>`).join('')}
  </svg>`;
}

/**
 * Logic circuit for a formula tree of and/or/not over named inputs (see core/logic.js).
 * Inputs on the left, output S on the right; gates drawn as AND / OR / NOT shapes.
 * Every leaf gets its own input row, so a variable used twice appears twice.
 */
export function circuitSVG(f) {
  f = JSON.parse(JSON.stringify(f)); // shared sub-trees would collide in the layout map
  const COL = 96, ROW = 48, PAD = 28, X0 = 44;
  const level = (n) => (n.op === 'var' ? 0 : 1 + Math.max(level(n.a), n.b ? level(n.b) : 0));
  let leaf = 0;
  const L = new Map(); // node -> { x, y, lvl }
  (function place(n) {
    if (n.op === 'var') { L.set(n, { x: X0, y: PAD + leaf++ * ROW, lvl: 0 }); return; }
    place(n.a); if (n.b) place(n.b);
    const lvl = level(n);
    const y = n.b ? (L.get(n.a).y + L.get(n.b).y) / 2 : L.get(n.a).y;
    L.set(n, { x: X0 + 40 + lvl * COL, y, lvl });
  })(f);
  const D = level(f);
  const W = X0 + 40 + D * COL + 70, H = PAD * 2 + Math.max(leaf - 1, 0) * ROW;
  const outPt = (n) => { const { x, y } = L.get(n); return n.op === 'var' ? [x + 9, y] : [x + 20, y]; };
  const wires = [], parts = [];
  const wire = ([x1, y1], [x2, y2]) => {
    const mx = Math.min(Math.max(x1 + 10, x2 - 22), x2 - 4);
    wires.push(`<path class="wire" d="M${x1} ${y1} H${mx} V${y2} H${x2}"/>`);
  };
  (function draw(n) {
    const { x, y } = L.get(n);
    if (n.op === 'var') {
      parts.push(`<text class="c-in" x="${x - 4}" y="${y + 5}" text-anchor="end">${n.n}</text><circle class="c-dot" cx="${x + 6}" cy="${y}" r="3"/>`);
      return;
    }
    if (n.op === 'and') parts.push(`<path class="gate" d="M${x - 22} ${y - 17} H${x + 2} A17 17 0 0 1 ${x + 2} ${y + 17} H${x - 22} Z"/><text class="c-lbl" x="${x - 4}" y="${y + 4}">AND</text>`);
    if (n.op === 'or') parts.push(`<path class="gate" d="M${x - 24} ${y - 17} Q${x - 4} ${y - 17} ${x + 20} ${y} Q${x - 4} ${y + 17} ${x - 24} ${y + 17} Q${x - 13} ${y} ${x - 24} ${y - 17} Z"/><text class="c-lbl" x="${x - 4}" y="${y + 4}">OR</text>`);
    if (n.op === 'not') parts.push(`<path class="gate" d="M${x - 18} ${y - 13} L${x + 10} ${y} L${x - 18} ${y + 13} Z"/><circle class="gate" cx="${x + 15}" cy="${y}" r="4.5"/>`);
    if (n.op === 'not') wire(outPt(n.a), [x - 18, y]);
    else {
      const inX = x - (n.op === 'or' ? 18 : 22);
      wire(outPt(n.a), [inX, y - 8]);
      wire(outPt(n.b), [inX, y + 8]);
    }
    draw(n.a); if (n.b) draw(n.b);
  })(f);
  const [ox, oy] = outPt(f);
  wires.push(`<path class="wire" d="M${ox} ${oy} H${ox + 28}"/>`);
  parts.push(`<text class="c-in" x="${ox + 34}" y="${oy + 5}">S</text>`);
  return `<svg class="circuit" viewBox="0 0 ${W + 10} ${H}" role="img" aria-label="Logic circuit">${wires.join('')}${parts.join('')}</svg>`;
}

/**
 * Possibility tree, drawn left to right. node: { label, children: [node], leaf?: string }
 * The root has no label; each child's label sits on the branch leading to it.
 */
export function treeSVG(root) {
  const COL = 84, ROW = 30, PAD = 20;
  let leaves = 0, depth = 0;
  const pos = new Map();
  (function place(n, d) {
    depth = Math.max(depth, d);
    if (!n.children?.length) { pos.set(n, { x: PAD + d * COL, y: PAD + leaves++ * ROW }); return; }
    n.children.forEach((c) => place(c, d + 1));
    const ys = n.children.map((c) => pos.get(c).y);
    pos.set(n, { x: PAD + d * COL, y: (Math.min(...ys) + Math.max(...ys)) / 2 });
  })(root, 0);
  const W = PAD * 2 + depth * COL + 70, H = PAD * 2 + (leaves - 1) * ROW;
  const out = [];
  (function draw(n) {
    const { x, y } = pos.get(n);
    for (const c of n.children || []) {
      const p = pos.get(c);
      out.push(`<line class="t-edge" x1="${x}" y1="${y}" x2="${p.x}" y2="${p.y}"/>`);
      out.push(`<text class="t-lbl" x="${(x + p.x) / 2 + 4}" y="${(y + p.y) / 2 - 4}">${c.label}</text>`);
      draw(c);
    }
    out.push(`<circle class="t-node${n.children?.length ? '' : ' is-leaf'}" cx="${x}" cy="${y}" r="${n.children?.length ? 3.5 : 4.5}"/>`);
    if (!n.children?.length && n.leaf) out.push(`<text class="t-leaf" x="${x + 10}" y="${y + 4}">${n.leaf}</text>`);
  })(root);
  return `<svg class="tree" viewBox="0 0 ${W} ${H}" role="img" aria-label="Possibility tree with ${leaves} outcomes">${out.join('')}</svg>`;
}

export function figureHTML(fig) {
  if (!fig) return '';
  if (fig.type === 'tree') return `<figure class="fig fig-wide">${treeSVG(fig.root)}</figure>`;
  if (fig.type === 'circuit') return `<figure class="fig fig-wide">${circuitSVG(fig.f)}</figure>`;
  if (fig.type === 'venn') return `<figure class="fig">${vennSVG(fig.sets, fig.mask)}</figure>`;
  if (fig.type === 'arrows') return `<figure class="fig">${arrowsSVG(fig)}</figure>`;
  return '';
}
