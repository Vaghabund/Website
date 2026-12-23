// ─────────────────────────────────────────────
// Image lightbox, and the video player shared by the project pages.
// ─────────────────────────────────────────────

import { el }        from './dom.js';
import { setImgSrc } from './theme.js';
import { markAi }    from './ai-mark.js';

// ── Image lightbox ────────────────────────────────────────────────────────
const lightbox = document.getElementById('lightbox');
const lbImg    = document.getElementById('lb-img');
const lbCtr    = document.getElementById('lb-counter');

let lbImgs = [], lbI = 0;

function lbShow() {
  setImgSrc(lbImg, lbImgs[lbI]);
  markAi(lbImg.parentElement, lbImgs[lbI]);
  lbCtr.textContent = `${lbI + 1} / ${lbImgs.length}`;
}

export function openImgLb(imgs, i) {
  lbImgs = imgs; lbI = i;
  lbShow();
  lightbox.classList.add('open');
}

function lbStep(d) {
  lbI = (lbI + d + lbImgs.length) % lbImgs.length;
  lbShow();
}

document.getElementById('lb-close').onclick = () => lightbox.classList.remove('open');
document.getElementById('lb-prev').onclick  = () => lbStep(-1);
document.getElementById('lb-next').onclick  = () => lbStep(1);
lightbox.addEventListener('click', e => { if (e.target === lightbox) lightbox.classList.remove('open'); });

// ── Reusable video player with sound + play/pause overlays ───────────────
const VIDEO_ICONS = {
  muted:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>',
  unmuted: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
  play:    '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>',
};

export function createVideoWrap(src, { silent = false, poster = null } = {}) {
  const wrap = el('div', 'plb-video-wrap');
  const video = document.createElement('video');
  video.src = src; video.className = 'plb-video';
  video.autoplay = true; video.loop = true; video.muted = true;
  video.setAttribute('playsinline', '');
  if (poster) video.poster = poster;

  let soundBtn = null;
  if (!silent) {
    soundBtn = el('button', 'plb-video-sound');
    soundBtn.type = 'button';
    soundBtn.setAttribute('aria-label', 'Toggle sound');
    soundBtn.innerHTML = VIDEO_ICONS.muted;
    soundBtn.addEventListener('click', e => {
      e.stopPropagation();
      video.muted = !video.muted;
      soundBtn.innerHTML = video.muted ? VIDEO_ICONS.muted : VIDEO_ICONS.unmuted;
      if (!video.muted) video.play().catch(() => {});
    });
  }

  const playOverlay = el('button', 'plb-video-play');
  playOverlay.type = 'button';
  playOverlay.setAttribute('aria-label', 'Play');
  playOverlay.innerHTML = VIDEO_ICONS.play;
  playOverlay.style.display = 'none';

  video.addEventListener('click', () => {
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  });
  video.addEventListener('play',  () => { playOverlay.style.display = 'none'; wrap.classList.remove('paused'); });
  video.addEventListener('pause', () => { playOverlay.style.display = '';     wrap.classList.add('paused');    });
  playOverlay.addEventListener('click', e => { e.stopPropagation(); video.play().catch(() => {}); });

  wrap.appendChild(video);
  if (soundBtn) wrap.appendChild(soundBtn);
  wrap.appendChild(playOverlay);
  return wrap;
}

// ── Global keyboard shortcuts for all lightboxes ─────────────────────────
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    lightbox.classList.remove('open');
    document.getElementById('impressum-lightbox')?.classList.remove('open');
  }
  if (lightbox.classList.contains('open')) {
    if (e.key === 'ArrowLeft')  lbStep(-1);
    if (e.key === 'ArrowRight') lbStep(1);
  }
});
