(() => {
  const hasFinePointer =
    window.matchMedia('(pointer: fine)').matches ||
    window.matchMedia('(any-pointer: fine)').matches;

  // Only keep the native cursor on touch-only devices. Some desktop and
  // hybrid browsers report hover capability inconsistently, so do not
  // require an additional any-hover match.
  if (!hasFinePointer) return;

  document.documentElement.classList.add('has-site-cursor');

  const cursor = document.createElement('div');
  cursor.className = 'site-cursor';
  cursor.dataset.label = 'VIEW';
  cursor.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cursor);

  const interactiveSelector = [
    'a',
    'button',
    'input',
    'select',
    'textarea',
    'summary',
    'label',
    '[role="button"]',
    '[data-cursor]',
    '.impact-card',
    '.about-photo-wrap'
  ].join(',');

  function hideCursor() {
    cursor.classList.remove('is-visible', 'is-active');
  }

  function updateCursor(event) {
    // Ignore touch contact on hybrid devices; the custom cursor follows mouse/pen only.
    if (event.pointerType === 'touch') return;

    cursor.style.left = event.clientX + 'px';
    cursor.style.top = event.clientY + 'px';
    cursor.classList.add('is-visible');

    const hit = document.elementFromPoint(event.clientX, event.clientY);
    const interactive = hit && hit.closest(interactiveSelector);

    if (interactive) {
      cursor.classList.add('is-active');
      cursor.dataset.label = interactive.dataset.cursor ||
        (interactive.matches('button,input,select,textarea,[role="button"]') ? 'SELECT' : 'VIEW');
    } else {
      cursor.classList.remove('is-active');
      cursor.dataset.label = 'VIEW';
    }
  }

  // Delegated pointer tracking works for links/cards added after page load too.
  document.addEventListener('pointermove', updateCursor, { passive: true, capture: true });
  window.addEventListener('blur', hideCursor);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hideCursor();
  });
})();
