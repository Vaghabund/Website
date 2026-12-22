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

// Wires a .theme-btn: draws the half-filled circle and toggles on click.
export function initThemeButton(btn) {
  btn.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor"/><path d="M8 1.5a6.5 6.5 0 0 1 0 13z" fill="currentColor"/></svg>';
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
