// ─────────────────────────────────────────────
// Project index — the text-first counterpart to the node canvas.
//
// Both platforms render the same thing: one long document with every
// project stacked in order, newest first. Each project is a section with a
// title, a hairline, a short text (the rest and the facts behind
// "Read more"), its links, then its media — video or hero full width, the
// remaining images in a two-column grid.
//
// Desktop (#desktop-list-view): the year-grouped index sits on the left and
// follows the scroll (scroll-spy); clicking a title scrolls to it. Inside a
// section the text column is sticky beside the media column. About closes it.
//
// Mobile (#mobile-view): a slim sticky bar (wordmark + Index); the index
// opens as a full-screen menu. A short intro leads the document and About
// closes it. Projects are addressable as #<id>.
// ─────────────────────────────────────────────

import PROJECTS                   from '../projects.js';
import { stripMd, fetchDetail, NO_STALE } from './utils.js';
import { el }                     from './dom.js';
import { createVideoWrap, openImgLb } from './lightbox.js';
import { markAi } from './ai-mark.js';
import { setImgSrc, initThemeButton } from './theme.js';

const isAbsolute = u => /^https?:\/\//i.test(u) || u.startsWith('media/');
const ARROW_OUT  = '↗'; // ↗

// ── Data ──────────────────────────────────────────────────────────────────
async function loadProject(p) {
  const detail  = await fetchDetail(p.id);
  const base    = `media/projects/${p.id}/`;
  const resolve = u => isAbsolute(u) ? u : base + u;

  const textDefs = Array.isArray(detail.texts) && detail.texts.length
    ? detail.texts
    : [{ file: 'description.md', label: 'Overview' }];
  const texts = (await Promise.all(textDefs.map(async t => {
    try {
      const raw = await fetch(base + (t.file || 'description.md'), NO_STALE).then(r => r.ok ? r.text() : null);
      return raw ? { label: t.label || 'Overview', body: stripMd(raw) } : null;
    } catch { return null; }
  }))).filter(Boolean);

  return {
    p, detail, texts,
    images: (detail.images || []).map(resolve),
    hero:   detail.hero ? resolve(detail.hero) : null,
    videos: (detail.videos || []).map(resolve),
    poster: detail.poster ? resolve(detail.poster) : null,
  };
}

// Projects grouped by year, newest first. `about` is never part of it.
async function loadGroups() {
  const items = await Promise.all(
    PROJECTS.filter(p => p.id !== 'about')
      .map(async p => ({ p, year: (await fetchDetail(p.id)).year || '' }))
  );
  items.sort((a, b) => b.year.localeCompare(a.year));
  const groups = [];
  items.forEach(({ p, year }) => {
    let g = groups[groups.length - 1];
    if (!g || g.year !== year) groups.push(g = { year, projects: [] });
    g.projects.push(p);
  });
  return groups;
}

// ── Videos only play while on screen ─────────────────────────────────────
const videoObserver = new IntersectionObserver(entries => {
  entries.forEach(({ target, isIntersecting }) => {
    if (isIntersecting) target.play().catch(() => {});
    else target.pause();
  });
}, { threshold: 0.25 });

function lazyVideo(src, opts) {
  const wrap  = createVideoWrap(src, opts);
  const video = wrap.querySelector('video');
  video.autoplay = false;
  video.removeAttribute('autoplay');
  video.preload = 'metadata';
  videoObserver.observe(video);
  return wrap;
}

// ── Image grid ───────────────────────────────────────────────────────────
// Images wider than 3:2 take a whole row, uncropped (.ix-cell-pano); the
// rest pair up two per row. A run of paired images with an odd count ends in
// one full-width cell (.ix-cell-wide) so no row is left half empty — unless
// that image is portrait (.ix-cell-tall), which would get far too tall.
const WIDE_RATIO = 1.5;

function layoutGrid(cells) {
  let run = [];
  const close = () => {
    const last = run[run.length - 1];
    // A leftover portrait stays half width rather than blowing up to full height.
    if (run.length % 2 && !last.classList.contains('ix-cell-tall')) last.classList.add('ix-cell-wide');
    run = [];
  };
  cells.forEach(c => {
    c.classList.remove('ix-cell-wide');
    if (c.classList.contains('ix-cell-pano')) close(); else run.push(c);
  });
  close();
}

// ── Section builder ──────────────────────────────────────────────────────
// Splits text into paragraphs; the first stays visible, the rest (any extra
// texts, then the facts) fold behind "Read more".
function buildText({ texts, detail }) {
  const wrap = el('div', 'ix-text');
  const paras = [];
  texts.forEach((t, ti) => {
    if (ti > 0) paras.push({ label: t.label });
    t.body.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean)
      .forEach(s => paras.push({ text: s }));
  });
  const more = el('div', 'ix-more-text');
  // Lead with whole paragraphs until there is enough to read (a one-line
  // greeting alone makes a thin teaser).
  let shown = 0, open = true;
  paras.forEach(x => {
    const node = x.label ? el('h4', 'ix-text-label', x.label) : el('p', '', x.text);
    if (open && x.text) { wrap.appendChild(node); shown += x.text.length; open = shown < 120; }
    else { open = false; more.appendChild(node); }
  });
  const facts = buildFacts(detail);
  if (facts) more.appendChild(facts);
  if (more.childNodes.length) {
    more.hidden = true;
    const btn = el('button', 'ix-read', 'Read more');
    btn.type = 'button';
    btn.addEventListener('click', () => {
      more.hidden = !more.hidden;
      btn.textContent = more.hidden ? 'Read more' : 'Show less';
    });
    wrap.append(more, btn);
  }
  return wrap;
}

// Year, tools and exhibitions, or null if there are none.
function buildFacts({ year, tools, exhibitions }) {
  const facts = el('dl', 'ix-facts');
  const add = (label, lines) => {
    facts.appendChild(el('dt', '', label));
    lines.forEach(l => facts.appendChild(el('dd', '', l)));
  };
  if (year) add('Year', [year]);
  if (tools?.length) add('Tools', [tools.join(' · ')]);
  if (exhibitions?.length) add('Exhibited', exhibitions);
  return facts.childNodes.length ? facts : null;
}

function buildSection(data) {
  const { p, detail, images, videos } = data;
  const section = el('article', 'ix-project');
  section.id = `p-${p.id}`;
  section.dataset.id = p.id;

  // ── Text column ──
  const info = el('div', 'ix-info');
  info.appendChild(el('h2', 'ix-title', p.title));

  info.appendChild(buildText(data));

  const links = el('div', 'ix-links');
  (detail.links || []).forEach(l => {
    const a = el('a', 'ix-link');
    a.href = l.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.textContent = `${l.label} ${l.url.endsWith('.zip') ? '↓' : ARROW_OUT}`;
    links.appendChild(a);
  });
  if (links.childNodes.length) info.appendChild(links);

  // ── Media column ──
  const media = el('div', 'ix-media');
  const all = images;
  const openAt = src => openImgLb(all, Math.max(0, all.indexOf(src)));
  const img = (src, cls, eager = false) => {
    const i = el('img', cls);
    i.loading = eager ? 'eager' : 'lazy';
    setImgSrc(i, src); i.alt = p.title;
    i.decoding = 'async';
    i.addEventListener('click', () => openAt(src));
    return i;
  };

  const lead = el('div', 'ix-lead');
  let rest = images;
  if (videos.length) {
    videos.forEach(src => lead.appendChild(lazyVideo(src, { silent: detail.silentVideos, poster: data.poster })));
  } else if (images.length) {
    const heroSrc = data.hero && images.includes(data.hero) ? data.hero : images[0];
    lead.appendChild(img(heroSrc, 'ix-hero'));
    rest = images.filter(s => s !== heroSrc);
  }
  if (lead.childNodes.length) media.appendChild(lead);

  if (rest.length) {
    const grid = el('div', 'ix-grid');
    const cells = rest.map(src => {
      const cell = el('div', 'ix-cell');
      cell.appendChild(img(src, ''));
      markAi(cell, src);
      grid.appendChild(cell);
      return cell;
    });
    cells.forEach(cell => {
      const i = cell.firstChild;
      const mark = () => {
        const ratio = i.naturalWidth / i.naturalHeight;
        if (ratio > WIDE_RATIO) cell.classList.add('ix-cell-pano');
        else if (ratio < 1) cell.classList.add('ix-cell-tall');
        layoutGrid(cells);
      };
      if (i.complete && i.naturalWidth) mark(); else i.addEventListener('load', mark, { once: true });
    });
    layoutGrid(cells);
    media.appendChild(grid);
  }

  section.append(info, media);
  return section;
}

// Builds the year-grouped button list. `extras` go in a final ungrouped block.
function buildIndexNav(groups, onSelect, extras = []) {
  const nav = el('nav', 'idx');
  const buttons = new Map();
  const addButton = (parent, id, label, onClick) => {
    const b = el('button', 'idx-item', label);
    b.type = 'button';
    b.addEventListener('click', onClick);
    if (id) buttons.set(id, b);
    parent.appendChild(b);
  };
  groups.forEach(({ year, projects }) => {
    const group = el('div', 'idx-group');
    if (year) group.appendChild(el('div', 'idx-year', year));
    projects.forEach(p => addButton(group, p.id, p.title, () => onSelect(p.id)));
    nav.appendChild(group);
  });
  if (extras.length) {
    const group = el('div', 'idx-group idx-extras');
    extras.forEach(x => addButton(group, x.id, x.label, x.onClick));
    nav.appendChild(group);
  }
  const setActive = id => buttons.forEach((b, k) => {
    const on = k === id;
    b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  });
  return { nav, setActive };
}

// Fills `doc` with every project section, in index order.
async function buildDocument(doc, groups) {
  const ordered = groups.flatMap(g => g.projects);
  const datas = await Promise.all(ordered.map(p => loadProject(p).catch(err => { console.error(err); return null; })));
  const sections = datas.filter(Boolean).map(d => buildSection(d));
  doc.append(...sections);
  return sections;
}

// Highlights the index entry for the section crossing the upper third.
function scrollSpy(root, sections, setActive) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) setActive(e.target.dataset.id); });
  }, { root, rootMargin: '-25% 0px -70% 0px' });
  sections.forEach(s => io.observe(s));
}

// ── Scrolling to a project ───────────────────────────────────────────────
// Images above a project load late and push it down. After a jump, `pinned`
// keeps the project in place until the visitor scrolls themself; a smooth
// scroll (`heading`) corrects its course once it comes to rest.
// `offset` returns the height to leave free above the project.
function projectScroller(scroller, offset) {
  let pinned = null, heading = null, restTimer = 0;
  const reset = () => { pinned = heading = null; };

  function to(id, smooth = false) {
    const section = scroller.querySelector(`#p-${CSS.escape(id)}`);
    if (!section) return false;
    const distance = section.getBoundingClientRect().top - scroller.getBoundingClientRect().top - offset();
    const arrived = !smooth || Math.abs(distance) < 2;
    pinned  = arrived ? id : null;
    heading = arrived ? null : id;
    scroller.scrollBy({ top: distance, behavior: smooth ? 'smooth' : 'auto' });
    return true;
  }

  const resizes = new ResizeObserver(() => { if (pinned) to(pinned); });
  ['wheel', 'pointerdown', 'keydown'].forEach(type =>
    scroller.addEventListener(type, reset, { capture: true, passive: true }));
  // A pause in scroll events rather than `scrollend`, which older iPhones lack.
  scroller.addEventListener('scroll', () => {
    clearTimeout(restTimer);
    restTimer = setTimeout(() => { if (heading) to(heading, true); }, 150);
  }, { passive: true });

  return { to, reset, watch: sections => sections.forEach(s => resizes.observe(s)) };
}

// ── Desktop ───────────────────────────────────────────────────────────────
// Returns { show, isAtTop } for js/view-switch.js. The document is built on the
// first show(), so a visitor who stays on the canvas never pays for its images.
export async function buildProjectList(containerId) {
  const container = document.getElementById(containerId);
  container.innerHTML = '';

  const groups = await loadGroups();
  const doc = el('main', 'ix-doc');
  const { nav, setActive } = buildIndexNav(groups, id => scroll.to(id, true),
    [{ id: 'about', label: 'About', onClick: () => scroll.to('about', true) }]);
  container.append(nav, doc);

  const scroll = projectScroller(doc, () => parseFloat(getComputedStyle(doc).scrollPaddingTop));

  async function build() {
    const [sections, aboutData] = await Promise.all([buildDocument(doc, groups), loadAbout()]);
    if (aboutData) {
      const about = buildAbout(aboutData);
      const media = el('div', 'ix-media');
      const pic = about.querySelector('.about-img');
      if (pic) media.appendChild(pic);
      about.appendChild(media);
      doc.appendChild(about);
      sections.push(about);
    }
    scrollSpy(doc, sections, setActive);
    setActive(sections[0]?.dataset.id);
    scroll.watch(sections);
  }

  let built = null;
  return {
    // Scrolls to project `id`, or to the very top; with neither, the list
    // stays where it was last left.
    async show(id = null, { smooth = false, top = false } = {}) {
      if (top) { scroll.reset(); doc.scrollTop = 0; }
      await (built ??= build());
      if (id) scroll.to(id, smooth);
    },
    // `target` is what the mouse is over: the index and a
    // long opened text have their own scroll.
    isAtTop: target => doc.scrollTop <= 0 && !(target.closest('.idx, .ix-info')?.scrollTop > 0),
  };
}

// ── About ─────────────────────────────────────────────────────────────────
const loadAbout = () => loadProject(PROJECTS.find(p => p.id === 'about')).catch(() => null);

function buildAbout(data) {
  const about = el('section', 'ix-project ix-about');
  about.id = 'p-about';
  about.dataset.id = 'about';
  const info = el('div', 'ix-info');
  info.appendChild(el('h2', 'ix-title', 'About'));
  if (data.images[0]) {
    const pic = el('img', 'about-img');
    pic.src = data.images[0]; pic.alt = 'Joel Tenenberg'; pic.loading = 'lazy';
    info.appendChild(pic);
  }
  if (data.texts.length) info.appendChild(buildText(data));
  const links = el('div', 'ix-links');
  (data.detail.links || []).forEach(l => {
    const a = el('a', 'ix-link', `${l.label} ${ARROW_OUT}`);
    a.href = l.url; a.target = '_blank'; a.rel = 'noopener noreferrer';
    links.appendChild(a);
  });
  info.appendChild(links);
  about.appendChild(info);
  return about;
}

// ── Mobile ────────────────────────────────────────────────────────────────
export async function buildMobileList() {
  const view = document.getElementById('mobile-view');
  if (!view) return;
  view.innerHTML = '';

  const groups = await loadGroups();
  const aboutData = await loadAbout();
  const aboutLinks = aboutData?.detail.links || [];
  const email = aboutLinks.find(l => /mail/i.test(l.label))?.url;
  const tagline = document.getElementById('site-header-intro')?.textContent || '';

  // ── Sticky bar ──
  const bar = el('header', 'm-bar');
  const mark = el('button', 'm-bar-mark');
  mark.type = 'button';
  mark.setAttribute('aria-label', 'Joel Tenenberg — back to top');
  const logo = el('img');
  logo.src = 'media/icons/Name_bold.svg'; logo.alt = '';
  mark.appendChild(logo);
  mark.addEventListener('click', () => go(''));
  const menuBtn = el('button', 'm-bar-btn', 'Index');
  menuBtn.type = 'button';
  menuBtn.setAttribute('aria-expanded', 'false');
  menuBtn.addEventListener('click', () => setMenu(menu.hidden));
  const themeBtn = el('button', 'theme-btn');
  themeBtn.type = 'button';
  initThemeButton(themeBtn);
  bar.append(mark, themeBtn, menuBtn);

  // ── Menu ──
  const extras = [{ id: 'about', label: 'About', onClick: () => go('about') }];
  if (email) extras.push({ label: 'Contact', onClick: () => { location.href = email; } });
  extras.push({ label: 'Instagram', onClick: () => window.open('https://www.instagram.com/vaghabund/', '_blank', 'noopener') });
  const { nav, setActive } = buildIndexNav(groups, go, extras);
  const menu = el('div', 'm-menu');
  menu.appendChild(nav);
  menu.hidden = true;

  // ── Document ──
  const doc = el('main', 'ix-doc');
  const intro = el('section', 'm-intro');
  intro.appendChild(el('p', 'm-intro-text', tagline ? tagline.charAt(0).toUpperCase() + tagline.slice(1) + '.' : ''));
  doc.appendChild(intro);

  view.append(bar, menu, doc);
  const sections = await buildDocument(doc, groups);

  if (aboutData) doc.appendChild(buildAbout(aboutData));

  // The footer sits at the end of the document instead of floating over it.
  const footer = document.getElementById('site-footer');
  if (footer) view.appendChild(footer);

  scrollSpy(view, sections, setActive);
  const scroll = projectScroller(view, () => bar.offsetHeight);
  scroll.watch(view.querySelectorAll('.ix-project'));

  function setMenu(open) {
    menu.hidden = !open;
    view.classList.toggle('menu-open', open);
    menuBtn.textContent = open ? 'Close' : 'Index';
    menuBtn.setAttribute('aria-expanded', String(open));
    if (open) menu.scrollTop = 0;
  }

  // The route is the hash: '' is the top, '#<id>' scrolls to a project.
  function route(smooth = false) {
    setMenu(false);
    const id = location.hash.slice(1);
    if (id && scroll.to(id, smooth)) return;
    scroll.reset();
    view.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
  }

  function go(id) {
    const target = id ? `#${id}` : location.pathname + location.search;
    history.pushState(null, '', target);
    route(true);
  }

  window.addEventListener('popstate', () => route(true));
  route();
}
