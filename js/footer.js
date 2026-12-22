// ─────────────────────────────────────────────
// Footer and Impressum lightbox.
// Self-contained — appended to <body> at runtime.
// ─────────────────────────────────────────────

const EMAIL = 'joeltenenberg@gmail.com';

// Keep the privacy text true: update it when the site starts loading anything
// from another server or storing anything new in the browser.
const LEGAL_HTML = `
  <h2>Impressum</h2>
  <p>Joel Tenenberg<br>Berlin, Germany</p>
  <p>Email: <a href="mailto:${EMAIL}">${EMAIL}</a></p>

  <h2>Privacy</h2>
  <p>This site has no analytics, no tracking and no advertising, and it sets no cookies. I am responsible for it; you can reach me at the email address above.</p>

  <h3>Hosting</h3>
  <p>The site is hosted on GitHub Pages (GitHub, Inc., USA). To deliver the pages, GitHub receives your IP address and technical details such as the time of the request and your browser type, and logs IP addresses for security. See <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener noreferrer">GitHub's privacy statement</a>.</p>

  <h3>Videos</h3>
  <p>Some videos are stored with Cloudflare R2 (Cloudflare, Inc., USA). Your browser connects to Cloudflare when a page with these videos loads, which passes on the same kind of data. See <a href="https://www.cloudflare.com/privacypolicy/" target="_blank" rel="noopener noreferrer">Cloudflare's privacy policy</a>.</p>
  <p>The legal basis for both is my legitimate interest in showing my work on a reliable and secure site (Art. 6(1)(f) GDPR). Both companies may process data in the USA. How long they keep it is set out in their policies.</p>

  <h3>Light and dark theme</h3>
  <p>If you switch the theme, your choice is saved in your own browser. It is never sent anywhere, and you can delete it by clearing this site's data.</p>

  <h3>Email</h3>
  <p>If you write to me, I use your address and message only to answer you (Art. 6(1)(b) or (f) GDPR), and delete them once they are no longer needed, unless I have to keep them by law. My mailbox is with Gmail (Google).</p>

  <h3>Your rights</h3>
  <p>You can ask for access to your data, for its correction, deletion or restriction, and for a copy of it, and you can object to its use. You can also complain to a data protection authority, for example the one in Berlin.</p>
`;

export function buildFooter() {
  const footer = document.createElement('footer');
  footer.id = 'site-footer';
  footer.innerHTML = `
    <a href="mailto:${EMAIL}">Contact</a>
    <span class="footer-socials">
      <a href="https://www.instagram.com/vaghabund/" target="_blank" rel="noopener noreferrer" aria-label="Instagram">Instagram</a>
    </span>
    <span class="footer-copy">© Joel Tenenberg ${new Date().getFullYear()}</span>
    <button class="footer-impressum">Impressum &amp; Privacy</button>
  `;
  document.body.appendChild(footer);

  const lb = document.createElement('div');
  lb.id = 'impressum-lightbox';
  lb.innerHTML = `
    <div id="imp-inner">${LEGAL_HTML}</div>
    <button id="imp-close" aria-label="Close">&#x2715;</button>
  `;
  document.body.appendChild(lb);

  footer.querySelector('.footer-impressum').onclick = () => lb.classList.add('open');
  document.getElementById('imp-close').onclick       = () => lb.classList.remove('open');
  lb.addEventListener('click', e => { if (e.target === lb) lb.classList.remove('open'); });
}
