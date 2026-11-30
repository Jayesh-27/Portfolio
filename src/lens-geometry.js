// Lens geometry of public/img/devices/quest-3-pov.webp, in the artwork's own pixel space (1672 x 941).
// Everything that has to line up with the lenses (the 3D headset hand-off, the VR menu viewports and
// their clip shapes) reads these numbers, so they live in one place.
export const LENS = {
  left: 405,
  right: 1269,
  y: 472,
  rx: 376,
  ry: 312,
  power: 2.4, // superellipse exponent: 2 is an ellipse, higher is boxier
};

// Where the artwork lands on screen (it is `object-fit: cover` on desktop and full width on narrow screens).
export function imagePlacement(image) {
  const box = image.getBoundingClientRect();
  const scale = Math.max(box.width / image.naturalWidth, box.height / image.naturalHeight);
  return {
    scale,
    left: box.left + (box.width - image.naturalWidth * scale) / 2,
    top: box.top + (box.height - image.naturalHeight * scale) / 2,
  };
}

export function lensAlignment(image, width, height) {
  const { scale, left: imageLeft, top: imageTop } = imagePlacement(image);

  // Lens centers in the POV artwork, and the spacing and vertical offset in the rear-facing scan.
  const left = imageLeft + LENS.left * scale;
  const right = imageLeft + LENS.right * scale;
  const lensY = imageTop + LENS.y * scale;
  const size = (right - left) * 350 / 150;
  const radius = 1.2 * Math.hypot(Math.max(left, width - right, (right - left) / 2), Math.max(lensY, height - lensY));
  return { x: (left + right) / 2, y: lensY - size * 10 / 350, size, left, right, lensY, radius };
}

// Left and right lens ellipses in CSS pixels.
export function lensRects(image) {
  const { scale, left, top } = imagePlacement(image);
  return [LENS.left, LENS.right].map(centerX => ({
    cx: left + centerX * scale,
    cy: top + LENS.y * scale,
    rx: LENS.rx * scale,
    ry: LENS.ry * scale,
  }));
}

// A CSS path() that keeps only the two lens openings.
export function lensClipPath(rects) {
  const exponent = 2 / LENS.power;
  const steps = 96;
  const shapes = rects.map(({ cx, cy, rx, ry }) => {
    let path = '';
    for (let i = 0; i < steps; i++) {
      const angle = (i / steps) * Math.PI * 2;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const x = cx + rx * Math.sign(c) * Math.abs(c) ** exponent;
      const y = cy + ry * Math.sign(s) * Math.abs(s) ** exponent;
      path += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return path + 'Z';
  });
  return `path("${shapes.join('')}")`;
}
