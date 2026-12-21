import { playPortraitIntro } from './portrait-intro.js';
import { setupHeadsetView } from './headset-view.js';
import { setupPortfolio } from './portfolio.js';

const portrait = document.querySelector('.portrait');
const browser = document.querySelector('.browser');
// Transparent eyewear layers registered to the final video frame.
// The archived Ray-Ban overlay can be restored by adding 'rayban' here.
const looks = ['quest3', 'quest3s'].map((name) => {
  const photo = new Image();
  photo.src = '/img/overlay-' + name + '.webp';
  return photo;
});

let lookIndex = -1;
let lookRevealed = false;
let portraitReady = false;
let portraitBounds = portrait.getBoundingClientRect();

const introFinished = playPortraitIntro(portrait.querySelector('video')).then(() => {
  document.documentElement.classList.add('ready');
  portraitReady = true;
  portraitBounds = portrait.getBoundingClientRect();
});
setupPortfolio();
setupHeadsetView(introFinished);

// ---- Glass-liquid cursor trail --------------------------------------------------------------
// Blobs are blurred + thresholded (goo filter) into a mask. The mask gets a drop shadow, a frosted
// glass body, bevel rims, and shows the eyewear photo through it like a slightly magnified lens.
// Moving: new blobs start small and slowly grow. Never fades: every blob scales down until gone.
const canvas = document.createElement('canvas');
canvas.className = 'glass';
canvas.setAttribute('aria-hidden', 'true');
canvas.hidden = true;
document.body.appendChild(canvas);
const ctx = canvas.getContext('2d');
const mk = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; };
const [trail, tctx] = mk(), [mask, mctx] = mk(), [tmp, xctx] = mk(), [rev, rctx] = mk();

let W = 0, H = 0;
let lastFrameTime;
function measurePortrait() { portraitBounds = portrait.getBoundingClientRect(); }
addEventListener('resize', measurePortrait);
document.querySelector('.hero').addEventListener('scroll', measurePortrait, { passive: true });

// Keep the filter and compositing passes near the trail, with room for the blur and shadow.
function fitCanvases() {
  const tile = 64;
  const padding = 48;
  let left = innerWidth, top = innerHeight, right = 0, bottom = 0;
  for (const { x, y, r } of blobs) {
    left = Math.min(left, x - r);
    top = Math.min(top, y - r);
    right = Math.max(right, x + r);
    bottom = Math.max(bottom, y + r);
  }
  left = Math.max(0, Math.floor((left - padding) / tile) * tile);
  top = Math.max(0, Math.floor((top - padding) / tile) * tile);
  W = Math.max(tile, Math.ceil((Math.min(innerWidth, right + padding) - left) / tile) * tile);
  H = Math.max(tile, Math.ceil((Math.min(innerHeight, bottom + padding) - top) / tile) * tile);
  for (const layer of [canvas, trail, mask, tmp, rev]) {
    if (layer.width !== W) layer.width = W;
    if (layer.height !== H) layer.height = H;
  }
  canvas.style.transform = 'translate(' + left + 'px, ' + top + 'px)';
  return { left, top };
}

const blobs = [];
const target = { x: 0, y: 0 }, pos = { x: 0, y: 0 };
let active = false, size = 0, running = false;

addEventListener('pointermove', (e) => {
  if (document.documentElement.classList.contains('headset-active') || browser.open) return;
  target.x = e.clientX; target.y = e.clientY;
  if (!active) { pos.x = target.x; pos.y = target.y; active = true; }
  if (!running) {
    running = true;
    lastFrameTime = undefined;
    requestAnimationFrame(frame);
  }
});
document.addEventListener('pointerleave', () => { active = false; });

// draw the mask tinted with `color`, with a copy of itself knocked out at (kx, ky) -> a thin bevel rim
function rim(color, kx, ky, alpha, blur) {
  xctx.clearRect(0, 0, W, H);
  xctx.globalCompositeOperation = 'source-over';
  xctx.drawImage(mask, 0, 0);
  xctx.globalCompositeOperation = 'destination-out';
  xctx.drawImage(mask, kx, ky);
  xctx.globalCompositeOperation = 'source-in';
  xctx.fillStyle = color; xctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalAlpha = alpha; ctx.filter = `blur(${blur}px)`;
  ctx.drawImage(tmp, 0, 0); ctx.restore();
}

function tint(color) {
  xctx.clearRect(0, 0, W, H);
  xctx.globalCompositeOperation = 'source-over';
  xctx.drawImage(mask, 0, 0);
  xctx.globalCompositeOperation = 'source-in';
  xctx.fillStyle = color; xctx.fillRect(0, 0, W, H);
}

function overlapsEyes() {
  const pr = portraitBounds;
  return blobs.some(({ x, y, r }) => {
    const ex = Math.max(pr.left + pr.width * .37, Math.min(x, pr.left + pr.width * .63));
    const ey = Math.max(pr.top + pr.height * .223, Math.min(y, pr.top + pr.height * .483));
    return Math.hypot(x - ex, y - ey) < r;
  });
}

function frame(now) {
  const elapsedFrames = lastFrameTime === undefined ? 1 : Math.min(3, (now - lastFrameTime) / (1000 / 60));
  lastFrameTime = now;
  const pr = portraitBounds;
  const moving = active && Math.hypot(target.x - pos.x, target.y - pos.y) > 1.5;
  size = moving ? 1 - (1 - size) * 0.98 ** elapsedFrames : size * 0.9 ** elapsedFrames; // starts small each time, grows while moving
  const shrink = 0.96 ** elapsedFrames;
  for (const p of blobs) p.r *= shrink;
  for (let i = blobs.length - 1; i >= 0; i--) if (blobs[i].r < 1.5) blobs.splice(i, 1);

  if (active) {
    const px = pos.x, py = pos.y;
    const follow = 1 - 0.78 ** elapsedFrames;
    pos.x += (target.x - pos.x) * follow;
    pos.y += (target.y - pos.y) * follow;
    if (moving) {
      const dx = pos.x - px, dy = pos.y - py;
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
      const rad = pr.height * (0.012 + size * (0.162 * 0.75 * 0.9 - 0.012));
      for (let i = 1; i <= steps; i++) blobs.push({ x: px + (dx * i) / steps, y: py + (dy * i) / steps, r: rad });
    }
  }
  if (!blobs.length) size = 0;

  // next eyewear each time the trail comes back onto the eyes
  const onEyes = portraitReady && overlapsEyes();
  if (onEyes && !lookRevealed) lookIndex = (lookIndex + 1) % looks.length;
  lookRevealed = onEyes;

  canvas.hidden = blobs.length === 0;
  if (!blobs.length) { running = false; return; }

  const { left, top } = fitCanvases();

  tctx.clearRect(0, 0, W, H);
  tctx.fillStyle = '#fff';
  tctx.beginPath();
  for (const { x, y, r } of blobs) {
    tctx.moveTo(x - left + r, y - top);
    tctx.arc(x - left, y - top, r, 0, Math.PI * 2);
  }
  tctx.fill();
  mctx.clearRect(0, 0, W, H);
  mctx.filter = 'url(#goo)';
  mctx.drawImage(trail, 0, 0);
  mctx.filter = 'none';

  ctx.clearRect(0, 0, W, H);

  // soft drop shadow
  tint('#2a2418');
  ctx.save(); ctx.globalAlpha = 0.22; ctx.filter = 'blur(10px)';
  ctx.drawImage(tmp, 6, 10); ctx.restore();

  // glass body (frosted tint)
  tint('rgba(255,255,255,0.28)');
  ctx.drawImage(tmp, 0, 0);

  // Clip only the hardware to the glass. The base portrait supplies the face and hair.
  const photo = looks[lookIndex];
  if (onEyes && photo?.complete && photo.naturalWidth) {
    rctx.clearRect(0, 0, W, H);
    rctx.globalCompositeOperation = 'source-over';
    rctx.drawImage(mask, 0, 0);
    rctx.globalCompositeOperation = 'source-in';
    rctx.drawImage(photo, pr.left - left, pr.top - top, pr.width, pr.height);
    ctx.drawImage(rev, 0, 0);
  }

  // bevel: dark inner edge, bright top-left rim, soft bottom-right glint
  rim('rgba(40,30,20,1)', -3, -4, 0.25, 1);
  rim('#fff', 6, 7, 0.95, 0.6);
  rim('#fff', -5, -6, 0.5, 0.8);

  requestAnimationFrame(frame);
}
