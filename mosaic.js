// Student life photo mosaics: a compact collage with an "Explore N photos" button.
// A click anywhere on the collage opens a spread view: every photo at full width
// with its caption (the image's alt text). A photo in the spread opens the lightbox.
(function () {
  const mosaics = document.querySelectorAll('.mosaic');
  if (!mosaics.length) return;
  const X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  let spread = null, opener = null;

  function open(m, start) {
    if (spread) return;
    opener = m.querySelector('.mosaic-open');
    const title = m.dataset.title || 'Photos';
    spread = document.createElement('div');
    spread.className = 'spread';
    spread.setAttribute('role', 'dialog');
    spread.setAttribute('aria-modal', 'true');
    spread.setAttribute('aria-label', title);
    const head = document.createElement('div');
    head.className = 'spread-head';
    head.innerHTML = '<h2></h2><button type="button" class="spread-close" aria-label="Close photos">' + X + '</button>';
    head.querySelector('h2').textContent = title;
    const grid = document.createElement('div');
    grid.className = 'spread-grid';
    [...m.querySelectorAll('a[href]')].forEach((a, i) => {
      const src = a.querySelector('img');
      const fig = document.createElement('figure');
      fig.className = 'spread-item';
      fig.style.setProperty('--i', i);
      const link = document.createElement('a');
      link.href = a.getAttribute('href');
      link.target = '_blank'; link.rel = 'noopener';
      link.setAttribute('aria-label', 'Open full size: ' + (src ? src.alt : ''));
      const img = document.createElement('img');
      img.src = src ? src.currentSrc || src.src : link.href;
      img.alt = src ? src.alt : '';
      img.decoding = 'async';
      const cap = document.createElement('figcaption');
      cap.textContent = img.alt;
      link.appendChild(img);
      fig.append(link, cap);
      grid.appendChild(fig);
    });
    spread.append(head, grid);
    document.body.appendChild(spread);
    document.body.style.overflow = 'hidden';
    head.querySelector('.spread-close').addEventListener('click', close);
    spread.addEventListener('click', (e) => { if (e.target === spread || e.target === grid || e.target === head) close(); });
    spread.getBoundingClientRect();
    requestAnimationFrame(() => spread.classList.add('open'));
    const target = grid.children[start] && start > 0 ? grid.children[start].querySelector('a') : head.querySelector('.spread-close');
    target.focus({ preventScroll: true });
    if (start > 0) grid.children[start].scrollIntoView({ block: 'center' });
  }

  function close() {
    if (!spread) return;
    const s = spread; spread = null;
    s.classList.add('closing');
    s.classList.remove('open');
    setTimeout(() => s.remove(), 180);
    document.body.style.overflow = '';
    if (opener) opener.focus({ preventScroll: true });
  }

  mosaics.forEach((m) => {
    m.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (a && (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0)) return;
      e.preventDefault();
      const tiles = [...m.querySelectorAll('a[href]')];
      open(m, a ? tiles.indexOf(a) : 0);
    });
  });

  document.addEventListener('keydown', (e) => {
    if (!spread || document.querySelector('.lb.open')) return;
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key === 'Tab') {
      const f = [...spread.querySelectorAll('button, a[href]')];
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!spread.contains(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
  }, true); // capture: runs before the lightbox's own Escape handler
})();
