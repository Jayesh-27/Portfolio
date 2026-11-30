import { lensRects } from './lens-geometry.js';

// Used when the 3D menu cannot run (no WebGL, or its files failed to load): the same six buttons as a
// flat glass panel inside each lens. The right lens holds the real menu, the left one is a decorative copy.
export function createMenuFallback({ view, image, menu }) {
  let copy = null;
  let visible = false;

  function select(id) {
    document.dispatchEvent(new CustomEvent('portfolio:menu-select', { detail: { id } }));
  }

  function place() {
    if (!visible) return;
    const [left, right] = lensRects(image);
    for (const [element, rect] of [[copy, left], [menu, right]]) {
      const width = rect.rx * 1.45;
      element.style.width = `${width}px`;
      element.style.left = `${rect.cx - width / 2}px`;
      element.style.top = `${rect.cy}px`;
      element.style.fontSize = `${Math.max(9, rect.rx * 0.07)}px`;
    }
  }

  const onClick = event => {
    const button = event.target.closest('button[data-id]');
    if (button) select(button.dataset.id);
  };

  addEventListener('resize', place);

  return {
    show() {
      if (visible) return;
      visible = true;
      copy ??= (() => {
        const clone = menu.cloneNode(true);
        clone.removeAttribute('aria-label');
        clone.setAttribute('aria-hidden', 'true');
        for (const button of clone.querySelectorAll('button')) button.tabIndex = -1;
        clone.addEventListener('click', onClick);
        view.append(clone);
        return clone;
      })();
      menu.addEventListener('click', onClick);
      menu.classList.add('vr-menu-flat');
      copy.classList.add('vr-menu-flat');
      copy.hidden = false;
      menu.hidden = false;
      place();
    },
    hide() {
      if (!visible) return;
      visible = false;
      menu.removeEventListener('click', onClick);
      menu.classList.remove('vr-menu-flat');
      menu.removeAttribute('style');
      if (copy) copy.hidden = true;
    },
  };
}
