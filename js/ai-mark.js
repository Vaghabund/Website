// ─────────────────────────────────────────────
// "AI" mark on generated images.
//
// Images listed under `aiImages:` in detail.md get a small "AI" in their lower
// right corner, in the list grid and in the lightbox. It is drawn by .ai-mark
// in style.css, not baked into the file, so cropped tiles keep it too.
// ─────────────────────────────────────────────

const generated = new Set();   // srcs of generated images

export function registerAiImages(srcs) {
  srcs.forEach(s => generated.add(s));
}

// Marks `frame`, the element wrapped around the image, if `src` is generated.
export function markAi(frame, src) {
  const on = generated.has(src);
  frame.classList.toggle('ai-mark', on);
  if (on) frame.title = 'AI-generated image'; else frame.removeAttribute('title');
}
