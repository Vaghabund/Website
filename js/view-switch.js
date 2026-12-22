// ─────────────────────────────────────────────
// View switch — node canvas ⇄ project list.
//
// The two views sit above one another like two parts of one page: the canvas
// on top, the list below. Scrolling down on the canvas slides on to the list,
// scrolling up from the top of the list slides back. Clicking a node opens
// that project in the list, and the toggle in the top bar jumps between them.
// The slide itself is CSS (see body.list-view in style.css).
// ─────────────────────────────────────────────

import { buildProjectList }  from './list.js';
import { initThemeButton }    from './theme.js';

// Same path data as media/icons/LOGO.svg (three petals + centre dot).
const LOGO_PATHS = [
  'M164.26,23.392c21.179,-27.227 60.479,-32.138 87.706,-10.958c27.227,21.179 32.138,60.479 10.958,87.706c-21.179,27.227 -60.479,32.138 -87.706,10.958c-27.227,-21.179 -32.138,-60.479 -10.958,-87.706Z',
  'M315.148,226.786c31.955,-12.99 68.445,2.408 81.435,34.363c12.99,31.955 -2.408,68.445 -34.363,81.435c-31.955,12.99 -68.445,-2.408 -81.435,-34.363c-12.99,-31.955 2.408,-68.445 34.363,-81.435Z',
  'M21.168,272.999c4.728,-34.169 36.308,-58.072 70.477,-53.343c34.169,4.728 58.072,36.308 53.343,70.477c-4.728,34.169 -36.308,58.072 -70.477,53.343c-34.169,-4.728 -58.072,-36.308 -53.343,-70.477Z',
  'M149.877,200.788c4.728,-34.169 36.308,-58.072 70.477,-53.343c34.169,4.728 58.072,36.308 53.343,70.477c-4.728,34.169 -36.308,58.072 -70.477,53.343c-34.169,-4.728 -58.072,-36.308 -53.343,-70.477Z',
];

const SVG_NS = 'http://www.w3.org/2000/svg';

let toggleEl, list, listReady;
let isList = false;

export function initViewSwitch() {
  toggleEl = document.getElementById('view-toggle');

  // The index is built up front; the projects themselves only load on the
  // first visit (see show() in js/list.js).
  listReady = buildProjectList('desktop-list-view').then(l => list = l);

  buildLogoMark();

  toggleEl?.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.view === 'nodes') leaveList();
      else if (!isList) { enterList(); listReady.then(l => l.show()); }
    });
  });

  document.getElementById('about-link')
    ?.addEventListener('click', () => openInList('about'));

  document.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('popstate', route);
  if (location.hash) route();

  initThemeButton(document.querySelector('#top-bar .theme-btn'), { segmented: true });

  syncToggle();
}

// Static corner mark — brand only, no menu behaviour. pointer-events:none in
// CSS so it can never swallow a wheel or click meant for the view underneath.
function buildLogoMark() {
  if (document.getElementById('logo-mark')) return;
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.id = 'logo-mark';
  svg.setAttribute('viewBox', '0 0 420 420');
  svg.setAttribute('aria-hidden', 'true');
  LOGO_PATHS.forEach(d => {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  });
  document.body.appendChild(svg);
}

function syncToggle() {
  toggleEl?.querySelectorAll('button').forEach(b => {
    const on = (b.dataset.view === 'list') === isList;
    b.classList.toggle('active', on);
    b.setAttribute('aria-pressed', String(on));
  });
  toggleEl?.classList.toggle('on-list', isList);
}

function setView(wantList) {
  if (wantList === isList) return;
  isList = wantList;
  switchedAt = performance.now();
  armed = false;
  syncToggle();
  document.body.classList.toggle('list-view', isList);
}

// Slides to the list with the given project (or 'about') at the top.
export function openInList(id) {
  const smooth = isList;   // already there: scroll to it instead of jumping
  if (isList) history.replaceState(history.state, '', `#${id}`);
  else enterList(id);
  listReady.then(l => l.show(id, { smooth }));
}

// ── Browser history ───────────────────────────────────────────────────────
// The canvas is the plain address; the list is #<project id>, the same links
// mobile uses, or #list. Entering the list adds a history step, so the
// browser's Back button returns to the canvas.
function enterList(id = 'list') {
  history.pushState({ fromNodes: true }, '', `#${id}`);
  setView(true);
}

function leaveList() {
  if (!isList) return;
  setView(false);
  // Undo the step instead of adding another. A visitor who came in on a
  // direct link has no canvas step to go back to.
  if (history.state?.fromNodes) history.back();
  else history.replaceState(null, '', location.pathname + location.search);
}

// Shows what the address says: on Back/Forward, and on arrival.
function route() {
  const id = location.hash.slice(1);
  document.getElementById('lightbox').classList.remove('open');
  setView(!!id);
  if (id) listReady.then(l => l.show(id === 'list' ? null : id));
}

// ── Scrolling between the views ───────────────────────────────────────────
const SLIDE_MS    = 600;   // matches --view-slide in style.css
const GESTURE_GAP = 150;   // ms without wheel events before a new gesture
const THRESHOLD   = 60;    // px of scrolling that count as meaning it

let switchedAt = -Infinity, lastWheel = -Infinity;
let travelled = 0;
// Whether the current gesture may switch views. One gesture switches at most
// once, and one that merely scrolls the list up to its top stops there —
// otherwise trackpad momentum would carry straight on into the other view.
let armed = false;

function onWheel(e) {
  if (e.ctrlKey || e.target.closest('#lightbox,#impressum-lightbox,#intro-overlay')) return;
  const now = performance.now();

  // Leftover momentum from the switch shouldn't scroll the arriving list.
  if (isList && now - switchedAt < SLIDE_MS && e.cancelable) e.preventDefault();

  if (now - lastWheel > GESTURE_GAP) {
    travelled = 0;
    armed = !isList || !!list?.isAtTop(e.target);
  }
  lastWheel = now;
  if (!armed || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;

  travelled += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;   // Firefox reports lines
  if (!isList && travelled > THRESHOLD) {
    enterList();
    listReady.then(l => l.show(null, { top: true }));
  } else if (isList && travelled < -THRESHOLD && list.isAtTop(e.target)) {
    leaveList();
  }
}
