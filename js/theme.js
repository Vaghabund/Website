// ─────────────────────────────────────────────
// Light / dark theme.
//
// The theme is `data-theme` on <html>, set before first paint by the inline
// script in index.html: the visitor's saved choice, else their system setting.
// Colours follow from the tokens in style.css.
//
// Some images also exist as a light picture, `<name>-light.webp`, listed under
// `lightVersions:` in detail.md. Images contrast with the page: the light
// theme shows the normal (dark) file, the dark theme shows the light one.
// ─────────────────────────────────────────────

const root = document.documentElement;
const KEY  = 'theme';

const withLight = new Set();   // srcs that have a -light counterpart

export const currentTheme = () => root.dataset.theme === 'light' ? 'light' : 'dark';

export function registerLightVersions(srcs) {
  srcs.forEach(s => withLight.add(s));
}

// The file to show for `src` in the current theme.
export function themedSrc(src) {
  return currentTheme() === 'dark' && withLight.has(src)
    ? src.replace(/\.webp$/i, '-light.webp')
    : src;
}

// Canvas node cards render at ~230px — the pre-generated -small.webp variant
// keeps tiny thumbnails from pulling the full 1600px asset.
const toThumb = src => src.replace(/\.webp$/i, '-small.webp');

// Sets an image's source and keeps it in step with the theme from then on.
export function setImgSrc(img, src, { thumb = false } = {}) {
  img._themeSrc = { src, thumb };
  if (withLight.has(src)) img.dataset.themed = ''; else delete img.dataset.themed;
  const file = themedSrc(src);
  img.src = thumb ? toThumb(file) : file;
}

function applyTheme(theme) {
  if (theme === currentTheme()) return;
  root.dataset.theme = theme;
  document.querySelectorAll('img[data-themed]').forEach(img => setImgSrc(img, img._themeSrc.src, img._themeSrc));
  document.querySelectorAll('.theme-btn').forEach(labelButton);
}

function labelButton(btn) {
  const label = `Switch to ${currentTheme() === 'dark' ? 'light' : 'dark'} mode`;
  btn.setAttribute('aria-label', label);
  btn.title = label;
}

const HALF_CIRCLE = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor"/><path d="M8 1.5a6.5 6.5 0 0 1 0 13z" fill="currentColor"/></svg>';
const SUN  = '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"><circle cx="8" cy="8" r="2.8"/><path d="M8 1.2v1.6M8 13.2v1.6M1.2 8h1.6M13.2 8h1.6M3.2 3.2l1.1 1.1M11.7 11.7l1.1 1.1M3.2 12.8l1.1-1.1M11.7 4.3l1.1-1.1"/></svg>';
const MOON = '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"><path d="M13.4 9.8A5.8 5.8 0 0 1 6.2 2.6a5.8 5.8 0 1 0 7.2 7.2z"/></svg>';

// Wires a .theme-btn: draws its icon and toggles on click. `segmented` draws
// a sun | moon switch in the style of the nodes | list one; the sliding block
// follows the theme in style.css.
export function initThemeButton(btn, { segmented = false } = {}) {
  btn.innerHTML = segmented
    ? `<span class="theme-pill"></span><span class="theme-seg">${SUN}</span><span class="theme-seg">${MOON}</span>`
    : HALF_CIRCLE;
  labelButton(btn);
  btn.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem(KEY, next); } catch { /* storage blocked: lasts for this visit */ }
    applyTheme(next);
  });
}

// Follow the system setting for as long as the visitor hasn't chosen.
matchMedia('(prefers-color-scheme: light)').addEventListener('change', e => {
  try { if (localStorage.getItem(KEY)) return; } catch { /* no saved choice */ }
  applyTheme(e.matches ? 'light' : 'dark');
});
