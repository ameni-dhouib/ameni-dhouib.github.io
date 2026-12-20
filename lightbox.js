/* Opens linked pictures in an overlay instead of a new tab.
   Certificates (.media-cert) keep their normal link behaviour. */
(function () {
  const IMG = /\.(webp|png|jpe?g|gif|avif)(\?.*)?$/i;
  const isPic = (a) => a && IMG.test(a.getAttribute('href') || '') && !a.closest('.media-cert, .mosaic');

  const css = `
  .lb { position: fixed; inset: 0; z-index: 1000; display: grid; place-items: center; padding: 3.5rem 1rem 3rem;
        background: rgb(10 12 16 / .88); opacity: 0; transition: opacity 200ms ease; }
  .lb.open { opacity: 1; }
  .lb figure { margin: 0; display: grid; justify-items: center; gap: .75rem; max-width: 100%; max-height: 100%; }
  .lb img { max-width: min(92vw, 1600px); max-height: calc(100vh - 8rem); width: auto; height: auto; border-radius: 6px;
            box-shadow: 0 20px 60px rgb(0 0 0 / .5); transform: scale(.96); transition: transform 240ms cubic-bezier(.23,1,.32,1); }
  .lb.open img { transform: none; }
  .lb figcaption { color: #e5e7eb; font-size: .875rem; text-align: center; max-width: 60ch; }
  .lb button { position: absolute; border: 0; background: rgb(255 255 255 / .12); color: #fff; width: 2.75rem; height: 2.75rem;
               border-radius: 50%; font-size: 1.5rem; line-height: 1; cursor: pointer; display: grid; place-items: center;
               transition: background 160ms ease, transform 160ms cubic-bezier(.23,1,.32,1); }
  .lb button:hover { background: rgb(255 255 255 / .24); }
  .lb button:active { transform: scale(.94); }
  .lb button:focus-visible { outline: 3px solid #60a5fa; outline-offset: 2px; }
  .lb .lb-close { top: 1rem; right: 1rem; }
  .lb .lb-prev { left: 1rem; top: 50%; margin-top: -1.375rem; }
  .lb .lb-next { right: 1rem; top: 50%; margin-top: -1.375rem; }
  .lb [hidden] { display: none; }
  @media (prefers-reduced-motion: reduce) { .lb, .lb img { transition: none; } }`;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  let box, img, cap, prev, next, group = [], index = 0, lastFocus = null;

  function build() {
    box = document.createElement('div');
    box.className = 'lb';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Picture viewer');
    box.innerHTML = '<button class="lb-close" type="button" aria-label="Close">&times;</button>' +
      '<button class="lb-prev" type="button" aria-label="Previous picture">&#8249;</button>' +
      '<button class="lb-next" type="button" aria-label="Next picture">&#8250;</button>' +
      '<figure><img alt=""><figcaption></figcaption></figure>';
    img = box.querySelector('img');
    cap = box.querySelector('figcaption');
    prev = box.querySelector('.lb-prev');
    next = box.querySelector('.lb-next');
    box.querySelector('.lb-close').addEventListener('click', close);
    prev.addEventListener('click', (e) => { e.stopPropagation(); show(index - 1); });
    next.addEventListener('click', (e) => { e.stopPropagation(); show(index + 1); });
    box.addEventListener('click', (e) => { if (e.target === box || e.target.tagName === 'FIGURE') close(); });
    document.body.appendChild(box);
  }

  function captionFor(a) {
    const fig = a.closest('figure');
    const fc = fig && fig.querySelector('figcaption');
    if (fc && fig.querySelectorAll('a').length === 1) return fc.textContent.trim();
    const i = a.querySelector('img');
    return (i && i.alt) || a.getAttribute('aria-label') || '';
  }

  function show(i) {
    index = (i + group.length) % group.length;
    const a = group[index];
    img.src = a.href;
    img.alt = (a.querySelector('img') || {}).alt || '';
    cap.textContent = captionFor(a);
    cap.hidden = !cap.textContent;
  }

  function open(a) {
    if (!box) build();
    const scope = a.closest('.spread-grid, .exp-gallery, .exp-fig, .gallery, figure, section') || document.body;
    group = [...scope.querySelectorAll('a[href]')].filter(isPic);
    if (!group.includes(a)) group = [a];
    prev.hidden = next.hidden = group.length < 2;
    show(group.indexOf(a));
    lastFocus = document.activeElement;
    box.style.display = 'grid';
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => box.classList.add('open'));
    box.querySelector('.lb-close').focus();
  }

  function close() {
    if (!box || box.style.display !== 'grid') return;
    box.classList.remove('open');
    document.documentElement.style.overflow = '';
    setTimeout(() => { box.style.display = 'none'; img.removeAttribute('src'); }, 200);
    if (lastFocus) lastFocus.focus();
  }

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!isPic(a) || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    open(a);
  });

  document.addEventListener('keydown', (e) => {
    if (!box || box.style.display !== 'grid') return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft' && group.length > 1) show(index - 1);
    else if (e.key === 'ArrowRight' && group.length > 1) show(index + 1);
    else if (e.key === 'Tab') {
      const f = [...box.querySelectorAll('button')].filter((b) => !b.hidden);
      const k = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(k + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
})();
