// ─────────────────────────────────────────────
// Theme connection lines — canvas only. Hovering a
// project node draws a line to every other project
// that shares at least one theme tag, labelled with
// the shared theme. Lives inside #canvas-root, so it
// pans/zooms with the canvas for free — no per-frame
// screen-space conversion needed.
// ─────────────────────────────────────────────

import { projectDataById, projectNodeById } from './state.js';
import { CANVAS_CX, CANVAS_CY }             from './layout.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const THEME_LABELS = {
  'photogrammetry':     'Photogrammetry',
  'plugin-engineering': 'Plugin Engineering',
  'generative-ai':      'Generative AI',
  'physical-object':    'Physical Object',
  'critical-theory':    'Critical Theory',
  'comfyui':            'ComfyUI',
  'interface-design':   'Interface Design',
};

// Lines sit under the node cards, labels in a second overlay above them.
const lineSvg  = document.getElementById('theme-line-overlay');
const labelSvg = document.getElementById('theme-label-overlay');

function nodeCenter(nodeEl) {
  return {
    cx: (parseInt(nodeEl.style.left) || 0) + (nodeEl._cw || nodeEl.offsetWidth  || 0) / 2,
    cy: (parseInt(nodeEl.style.top)  || 0) + (nodeEl._ch || nodeEl.offsetHeight || 0) / 2,
  };
}

function themesOf(id) {
  return projectDataById[id]?.detail?.themes || [];
}

// Quadratic-bezier "noodle" with its control point on the canvas centre (the
// hub the ring-arranged nodes sit around). Every connection, neighbours
// included, therefore bends through the open middle, and its midpoint — where
// the label goes — lands halfway between the nodes' own midpoint and the hub.
function noodlePath(x1, y1, x2, y2) {
  return {
    d: `M ${x1},${y1} Q ${CANVAS_CX},${CANVAS_CY} ${x2},${y2}`,
    pointAt(t) {
      const a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t;
      return {
        x: a * x1 + b * CANVAS_CX + c * x2,
        y: a * y1 + b * CANVAS_CY + c * y2,
      };
    },
  };
}

// ── Label placement ───────────────────────────────────────────────────────
const LABEL_GAP    = 8;  // clear space kept around a label, canvas px
const STACK_OFFSET = 16; // image-stack layers peek out this far right/below

function nodeRect(nodeEl) {
  const { cx, cy } = nodeCenter(nodeEl);
  const x = parseInt(nodeEl.style.left) || 0;
  const y = parseInt(nodeEl.style.top)  || 0;
  return { x1: x, y1: y, x2: 2 * cx - x + STACK_OFFSET, y2: 2 * cy - y + STACK_OFFSET };
}

function labelRect({ x, y }, w, h) {
  return {
    x1: x - w / 2 - LABEL_GAP, y1: y - h / 2 - LABEL_GAP,
    x2: x + w / 2 + LABEL_GAP, y2: y + h / 2 + LABEL_GAP,
  };
}

const overlaps = (a, b) => a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;

// Starts at the middle of the noodle and slides outward along it, alternating
// sides, to the nearest spot clear of every obstacle (cards and labels already
// placed). Falls back to the middle — still readable, as labels paint on top.
function placeLabel(noodle, w, h, obstacles) {
  for (let step = 0; step <= 0.4; step += 0.02) {
    for (const t of [0.5 + step, 0.5 - step]) {
      const point = noodle.pointAt(t);
      const rect  = labelRect(point, w, h);
      if (!obstacles.some(o => overlaps(rect, o))) return { point, rect };
    }
  }
  const point = noodle.pointAt(0.5);
  return { point, rect: labelRect(point, w, h) };
}

function clearLines() {
  lineSvg.innerHTML = '';
  labelSvg.innerHTML = '';
}

// id of the project currently showing lines, or null. Tracked so drag/resize
// (js/nodes.js) can call refreshLines() to reposition the same set of lines
// every frame without re-running hover detection or re-triggering the fade.
let hoveredId = null;

// Rebuilds the line/label elements from scratch at hoveredId's and its
// related nodes' *current* positions — cheap enough (a handful of DOM
// nodes) to call on every drag/resize move for live-following noodles.
function render() {
  clearLines();
  const fromEl = projectNodeById[hoveredId];
  const themes = themesOf(hoveredId);
  if (!fromEl || !themes.length) return;

  const from = nodeCenter(fromEl);
  const obstacles = Object.values(projectNodeById).map(nodeRect);

  Object.keys(projectNodeById).forEach(otherId => {
    if (otherId === hoveredId) return;
    const shared = themes.filter(t => themesOf(otherId).includes(t));
    if (!shared.length) return;
    const toEl = projectNodeById[otherId];
    if (!toEl) return;
    const to = nodeCenter(toEl);
    const noodle = noodlePath(from.cx, from.cy, to.cx, to.cy);

    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', noodle.d);
    path.setAttribute('class', 'theme-line');
    lineSvg.appendChild(path);

    const label = document.createElementNS(SVG_NS, 'text');
    label.setAttribute('class', 'theme-line-label');
    label.textContent = shared.map(t => THEME_LABELS[t] || t).join(' · ');
    labelSvg.appendChild(label);

    const { width, height } = label.getBBox();
    const { point, rect } = placeLabel(noodle, width, height, obstacles);
    label.setAttribute('x', point.x);
    label.setAttribute('y', point.y);
    obstacles.push(rect);
  });
}

function drawLinesFrom(id) {
  hoveredId = id;
  render();
  // Fade both overlays in on the next frame, rather than snapping in —
  // simpler than per-line fades, and the whole constellation reads as one
  // reveal. On mouseleave we only fade it back out (see hideLines) and
  // leave the now-invisible lines in place; the next drawLinesFrom() call
  // clears them at its own start, so there's nothing to clean up here.
  requestAnimationFrame(() => {
    if (!hoveredId) return;
    lineSvg.classList.add('visible');
    labelSvg.classList.add('visible');
  });
}

function hideLines() {
  hoveredId = null;
  lineSvg.classList.remove('visible');
  labelSvg.classList.remove('visible');
}

// Called once per project node from js/nodes.js after it's registered.
export function bindThemeLineHover(nodeEl, id) {
  nodeEl.addEventListener('mouseenter', () => drawLinesFrom(id));
  nodeEl.addEventListener('mouseleave', hideLines);
}

// Called from js/nodes.js's drag/resize move handlers so the lines track
// the node live instead of only updating on the next hover. No-ops when
// nothing is currently hovered/showing lines.
export function refreshLines() {
  if (hoveredId) render();
}
