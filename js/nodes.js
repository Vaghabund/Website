// ─────────────────────────────────────────────
// Canvas node builders.
// makeNode wraps content in a draggable/resizable
// node shell; buildProjectNode creates a single
// project card that opens the project lightbox.
// ─────────────────────────────────────────────

import { state, projectDataById, projectNodeById } from './state.js';
import { SZ }                                from './layout.js';
import { el, placeCentered }                 from './dom.js';
import { openProjectLb }                    from './lightbox.js';
import { toThumb }                           from './utils.js';
import { bindThemeLineHover, refreshLines }  from './theme-lines.js';

// ── Shared node shell ─────────────────────────────────────────────────────
// Returns { nodeEl, content } where content is where the node's body goes.
export function makeNode(cls, label, w, h, { resizable = true, aspect = null } = {}) {
  const nodeEl = el('div', `node ${cls}`);
  nodeEl.style.width = w + 'px';
  if (h) nodeEl.style.height = h + 'px';

  const bar = el('div', 'node-bar');
  bar.appendChild(el('span', 'node-bar-label', label));
  nodeEl.appendChild(bar);

  const content = el('div', 'node-content');
  nodeEl.appendChild(content);

  const resizeHandle = resizable ? el('div', 'node-resize') : null;
  if (resizeHandle) nodeEl.appendChild(resizeHandle);

  // Per-node drag via bar — suppresses click propagation if the mouse moved.
  bar.addEventListener('mousedown', e => {
    e.stopPropagation();
    const startX = e.clientX, startY = e.clientY;
    const startL = parseInt(nodeEl.style.left), startT = parseInt(nodeEl.style.top);
    let moved = false;
    let linesRafPending = false;
    function onMove(e) {
      if (!moved && Math.hypot(e.clientX - startX, e.clientY - startY) > 4) moved = true;
      nodeEl.style.left = Math.round(startL + (e.clientX - startX) / state.zoom) + 'px';
      nodeEl.style.top  = Math.round(startT + (e.clientY - startY) / state.zoom) + 'px';
      // Rebuilding the theme-line SVG is real DOM work — batch it to once
      // per frame instead of once per raw mousemove, or a fast real mouse
      // (far higher event rate than a scripted drag) makes the node feel
      // laggy/unresponsive under all that churn.
      if (!linesRafPending) {
        linesRafPending = true;
        requestAnimationFrame(() => { refreshLines(); linesRafPending = false; });
      }
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup',   onUp);
      if (moved) nodeEl.addEventListener('click', e => e.stopPropagation(), { once: true, capture: true });
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup',   onUp);
  });

  if (!resizeHandle) return { nodeEl, content };

  // Resize via bottom-right dot.
  resizeHandle.addEventListener('mousedown', e => {
    e.stopPropagation();
    const startX = e.clientX, startY = e.clientY;
    const startW = nodeEl.offsetWidth, startH = nodeEl.offsetHeight;
    let moved = false;
    let linesRafPending = false;
    function onMove(e) {
      if (!moved && Math.hypot(e.clientX - startX, e.clientY - startY) > 4) moved = true;
      const newW = Math.max(80, startW + (e.clientX - startX) / state.zoom);
      const ar   = aspect ?? nodeEl._aspect ?? null;
      const newH = ar ? newW * ar : Math.max(40, startH + (e.clientY - startY) / state.zoom);
      nodeEl.style.width  = Math.round(newW) + 'px';
      nodeEl.style.height = Math.round(newH) + 'px';
      nodeEl._cw = Math.round(newW); nodeEl._ch = Math.round(newH);
      if (!linesRafPending) {
        linesRafPending = true;
        requestAnimationFrame(() => { refreshLines(); linesRafPending = false; });
      }
    }
    function onUp() {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup',   onUp);
      if (moved) nodeEl.addEventListener('click', e => e.stopPropagation(), { once: true, capture: true });
    }
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup',   onUp);
  });

  return { nodeEl, content };
}

// ── Project data registration ─────────────────────────────────────────────
// Everything openProjectLb() needs, independent of whether the project also
// gets a canvas node. "about" is registered but never built as a node — it's
// reached through the top-bar link instead (see js/view-switch.js).
export function registerProjectData(p, detail, texts, images) {
  const modelSrc = detail.model
    ? (/^https?:\/\//i.test(detail.model) || detail.model.startsWith('media/')
        ? detail.model
        : `media/projects/${p.id}/${detail.model}`)
    : null;

  const hasDetail = !!(detail.year || detail.role || detail.timeline || detail.tools?.length || detail.links?.length);

  projectDataById[p.id] = {
    project: p, detail, texts,
    images: images.length ? images : [],
    hasDetail, modelSrc,
  };
  return projectDataById[p.id];
}

// ── Hover video preview ───────────────────────────────────────────────────
// Plays a short muted loop over the node's image while hovered. The <video> is
// created and its file fetched on the first hover, so nodes cost nothing
// until someone actually points at them.
function bindVideoPreview(nodeEl, stack, src) {
  let video = null;
  nodeEl.addEventListener('mouseenter', () => {
    if (!video) {
      video = document.createElement('video');
      video.className = 'node-preview-video';
      video.src = src;
      video.muted = true; video.loop = true;
      video.setAttribute('playsinline', '');
      video.preload = 'auto';
      video.addEventListener('playing', () => video.classList.add('is-playing'));
      stack.appendChild(video);
    }
    video.play().catch(() => {});
  });
  nodeEl.addEventListener('mouseleave', () => {
    if (!video) return;
    video.pause();
    video.classList.remove('is-playing');
    video.currentTime = 0;
  });
}

// ── Hover image preview ───────────────────────────────────────────────────
// For nodes without a preview clip: crossfades to another of the project's
// images while hovered. Like the video, it is only fetched on first hover.
function bindImagePreview(nodeEl, stack, src) {
  let img = null;
  nodeEl.addEventListener('mouseenter', () => {
    if (!img) {
      img = document.createElement('img');
      img.className = 'node-preview-img';
      img.alt = '';
      img.decoding = 'async';
      img.addEventListener('load', () => {
        if (nodeEl.matches(':hover')) img.classList.add('is-shown');
      });
      img.src = src;
      stack.appendChild(img);
    }
    if (img.complete && img.naturalWidth) img.classList.add('is-shown');
  });
  nodeEl.addEventListener('mouseleave', () => img?.classList.remove('is-shown'));
}

// ── Project card ──────────────────────────────────────────────────────────
// Single draggable card per project on the canvas; click opens the project
// lightbox with the full tabbed overview.
export function buildProjectNode(p, detail, texts, images) {
  const W = SZ.project.w, H = SZ.project.h;

  const { images: imageSrcs } = registerProjectData(p, detail, texts, images);

  const { nodeEl, content } = makeNode('node-image node-project', p.title, W, H, { resizable: false });

  // Stack layers — positioned behind and offset down-right from the node wrapper.
  const STACK_DEPTH = 2;
  const stackCount = Math.min(STACK_DEPTH, imageSrcs.length - 1);
  for (let s = stackCount; s >= 1; s--) {
    const layer = el('div', `node-stack-layer node-stack-layer-${s}`);
    const layerImg = document.createElement('img');
    layerImg.src     = toThumb(imageSrcs[s]);
    layerImg.alt     = '';
    layerImg.loading = 'lazy';
    layer.appendChild(layerImg);
    nodeEl.appendChild(layer);
  }

  const stack = el('div', 'image-stack');
  const img   = document.createElement('img');
  const heroSrc = detail._resolvedHero || imageSrcs[0];
  img.src = heroSrc ? toThumb(heroSrc) : 'media/icons/LOGO.svg';
  img.alt = `${p.title} preview`; img.loading = 'lazy';
  stack.appendChild(img);
  if (imageSrcs.length > 1) stack.appendChild(el('div', 'image-count', String(imageSrcs.length)));
  content.appendChild(stack);

  if (detail._resolvedPreview) {
    bindVideoPreview(nodeEl, stack, detail._resolvedPreview);
  } else {
    const alt = imageSrcs.find(s => s !== heroSrc);
    if (alt) bindImagePreview(nodeEl, stack, toThumb(alt));
  }

  nodeEl.addEventListener('click', e => {
    if (e.target.closest('.node-bar')) return;
    e.stopPropagation();
    openProjectLb(p.id);
  });

  const hasZip = (detail.links || []).some(l => l.url?.endsWith('.zip'));
  if (hasZip) {
    const badge = el('div', 'node-download-badge');
    const badgeImg = document.createElement('img');
    badgeImg.src = 'media/icons/Goodie.svg';
    badgeImg.alt = 'Download available';
    badge.appendChild(badgeImg);
    nodeEl.appendChild(badge);
  }

  placeCentered(nodeEl, p.x, p.y, W, H);
  projectNodeById[p.id] = nodeEl;
  bindThemeLineHover(nodeEl, p.id);
}


