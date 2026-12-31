/* Light and dark theme, for the Lens and its guides. Loaded before the styles, so the page never flashes the wrong one.
   It follows the computer's setting until the person chooses. The choice is kept in this browser only. */
(function () {
  'use strict';
  const KEY = 'clinicalregistry-lens-theme',
    root = document.documentElement,
    system = matchMedia('(prefers-color-scheme: dark)');
  // Reading or saving can fail when the browser blocks storage. The switch still works for this visit.
  let chosen = null;
  try {
    chosen = localStorage.getItem(KEY);
  } catch {}
  const current = () =>
    chosen === 'dark' || chosen === 'light' ? chosen : system.matches ? 'dark' : 'light';
  function show() {
    root.dataset.theme = current();
    document.getElementById('theme')?.setAttribute('aria-checked', String(current() === 'dark'));
  }
  show();
  system.addEventListener('change', show);
  // Keep other open tabs, such as the guides, in step.
  addEventListener('storage', (e) => {
    if (e.key === KEY) {
      chosen = e.newValue;
      show();
    }
  });
  addEventListener('DOMContentLoaded', () => {
    show();
    document.getElementById('theme').onclick = () => {
      chosen = current() === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem(KEY, chosen);
      } catch {}
      show();
    };
  });
})();
