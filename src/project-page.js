import { imagePlacement, LENS, lensRects } from './lens-geometry.js';

// The "Top Projects" / "Projects" hand-off: the camera zooms into the right lens of the POV artwork until it fills the
// screen. The real artwork is scaled (no second copy, no overlay, so nothing changes brightness), and
// every frame the zoom state goes to `onZoom` so the 3D menu zooms with it. Playing it with `reverse`
// zooms back out to the two lenses.
const clamp = value => Math.min(1, Math.max(0, value));
const inOut = value => (value < 0.5 ? 4 * value ** 3 : 1 - (-2 * value + 2) ** 3 / 2);
const DURATION = 1800;

export function createProjectPage({ image, onZoom }) {
  let geometry = null;
  let progress = 0;
  let direct = false;
  let zoomed = false; // the artwork is (partly) zoomed and wants re-measuring on resize

  function measure() {
    // Measure the artwork as it lies untransformed, then put the zoom back.
    const transform = image.style.transform;
    image.style.transform = '';
    const box = image.getBoundingClientRect();
    const { scale, left, top } = imagePlacement(image);
    const base = lensRects(image);
    image.style.transform = transform;
    const center = { x: left + LENS.right * scale, y: top + LENS.y * scale };
    // Zoom until the lens (a rounded ellipse) covers every corner of the screen.
    const fill = Math.hypot(innerWidth / 2 / (LENS.rx * scale), innerHeight / 2 / (LENS.ry * scale)) * 1.02;
    image.style.transformOrigin = `${center.x - box.left}px ${center.y - box.top}px`;
    geometry = { center, fill, base };
  }

  function render(value) {
    progress = value;
    const { center, fill, base } = geometry;
    // A phone needs a much larger scale change. Use a steady zoom rate with
    // gentle ends so the lens is still visible during the first half.
    const move = direct ? value * value * (3 - 2 * value) : inOut(clamp(value / 0.9));
    const grow = direct ? fill ** move : 1 + (fill - 1) * move ** 1.5;
    const dx = (innerWidth / 2 - center.x) * move;
    const dy = (innerHeight / 2 - center.y) * move;
    image.style.transform = value > 0 ? `translate(${dx}px, ${dy}px) scale(${grow})` : '';
    const rects = base.map(rect => ({
      cx: center.x + (rect.cx - center.x) * grow + dx,
      cy: center.y + (rect.cy - center.y) * grow + dy,
      rx: rect.rx * grow,
      ry: rect.ry * grow,
    }));
    onZoom?.(value > 0 ? { u: move, grow, progress: value, rects } : null);
  }

  function open() {
    measure();
    zoomed = true;
  }

  addEventListener('resize', () => {
    if (!zoomed) return;
    measure();
    render(progress);
  });

  return {
    async play(reverse = false, options = {}) {
      direct = Boolean(options.direct);
      const duration = direct ? (reverse ? 950 : 1450) : DURATION;
      const hold = direct && !reverse ? 350 : 0;
      open();
      render(reverse ? 1 : 0);
      const start = performance.now() + hold;
      await new Promise(resolve => {
        function frame(now) {
          const elapsed = clamp((now - start) / duration);
          render(reverse ? 1 - elapsed : elapsed);
          if (elapsed < 1) requestAnimationFrame(frame);
          else resolve();
        }
        requestAnimationFrame(frame);
      });
      if (reverse) this.hide();
    },
    show() {
      open();
      render(1);
    },
    hide() {
      direct = false;
      zoomed = false;
      progress = 0;
      image.style.transform = '';
      image.style.transformOrigin = '';
      onZoom?.(null);
    },
  };
}
