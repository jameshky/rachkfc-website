(() => {
  const hasFineHoverPointer = window.matchMedia(
    '(any-pointer: fine) and (any-hover: hover)'
  ).matches;

  // Touch-only devices have no visible system pointer to replace.
  if (!hasFineHoverPointer) return;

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
  document.addEventListener('pointermove', updateCursor, { passive: true });
  window.addEventListener('blur', hideCursor);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hideCursor();
  });
})();
