async function createQuestAtlas() {
  // The fallback uses rendered angles of the same mesh instead of warping a product photo.
  const image = new Image();
  image.src = '/img/devices/quest-3-turn.webp';
  await image.decode();
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  const columns = 8;
  const rows = 6;
  const frameWidth = image.naturalWidth / columns;
  const frameHeight = image.naturalHeight / rows;

  function draw(width, height, { x, y, size, turn = 0, roll = 0 }) {
    const ratio = Math.min(devicePixelRatio, 1.5);
    const pixelsWide = Math.round(width * ratio);
    const pixelsHigh = Math.round(height * ratio);
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    }
    const frame = Math.round(turn * (columns * rows - 1));
    const scale = size / 350;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);
    context.save();
    context.translate(x, y);
    context.rotate(-roll);
    context.scale(scale, scale);
    context.drawImage(image, (frame % columns) * frameWidth, Math.floor(frame / columns) * frameHeight,
      frameWidth, frameHeight, -frameWidth / 2, -frameHeight / 2, frameWidth, frameHeight);
    context.restore();
  }

  return { canvas, draw };
}

function dockQuest(quest, renderer) {
  const { canvas, draw } = renderer;
  canvas.className = 'quest-model-idle';
  canvas.hidden = false;
  canvas.style.opacity = '';
  if (canvas.parentElement !== quest) quest.append(canvas);
  const width = Math.ceil(quest.clientWidth * 1.4);
  const height = Math.ceil(quest.clientWidth * 1.05);
  if (width) draw(width, height, { x: width / 2, y: height / 2, size: quest.clientWidth });
}

function lensAlignment(image, width, height) {
  const box = image.getBoundingClientRect();
  const scale = Math.max(box.width / image.naturalWidth, box.height / image.naturalHeight);
  const imageLeft = box.left + (box.width - image.naturalWidth * scale) / 2;
  const imageTop = box.top + (box.height - image.naturalHeight * scale) / 2;

  // Lens centers in the POV artwork, and the spacing and vertical offset in the rear-facing scan.
  const left = imageLeft + 405 * scale;
  const right = imageLeft + 1269 * scale;
  const lensY = imageTop + 472 * scale;
  const size = (right - left) * 350 / 150;
  const radius = 1.2 * Math.hypot(Math.max(left, width - right, (right - left) / 2), Math.max(lensY, height - lensY));
  return { x: (left + right) / 2, y: lensY - size * 10 / 350, size, left, right, lensY, radius };
}

const clamp = value => Math.min(1, Math.max(0, value));
const smooth = value => value * value * (3 - 2 * value);

async function playQuestTransition(quest, view, image, renderer, reverse = false) {
  const { canvas, draw } = renderer;
  quest.style.animationPlayState = 'paused';
  const box = quest.getBoundingClientRect();
  const origin = {
    x: box.x + box.width / 2,
    y: box.y + box.height / 2,
    size: quest.clientWidth,
    roll: -parseFloat(getComputedStyle(quest).rotate) * Math.PI / 180,
  };
  const duration = 1570;

  canvas.className = 'headset-turn';
  document.body.append(canvas);
  canvas.hidden = false;
  view.hidden = false;

  let width = innerWidth;
  let height = innerHeight;
  let target = lensAlignment(image, width, height);

  function render(progress) {
    if (width !== innerWidth || height !== innerHeight) {
      width = innerWidth;
      height = innerHeight;
      target = lensAlignment(image, width, height);
    }
    const movement = 1 - (1 - clamp(progress / .80)) ** 1.55;
    const turn = smooth(clamp(progress / .68));
    const approach = clamp((progress - .29) / .51) ** 2.15;
    const reveal = clamp((progress - .80) / .20);
    const modelOpacity = 1 - smooth(clamp((reveal - .40) / .60));
    if (modelOpacity > 0) {
      draw(width, height, {
        x: origin.x + (target.x - origin.x) * movement,
        y: origin.y + (target.y - origin.y) * movement,
        size: origin.size + (target.size - origin.size) * approach,
        roll: origin.roll * (1 - turn),
        turn,
      });
    }
    canvas.style.opacity = String(modelOpacity);
    view.style.opacity = String(smooth(clamp(reveal / .32)));
    if (reveal > 0 && reveal < 1) {
      const radius = target.radius * (.06 + .94 * (1 - (1 - reveal) ** 1.65));
      const feather = radius * .86;
      const iris = x => `radial-gradient(circle at ${x}px ${target.lensY}px, #000 ${feather}px, transparent ${radius}px)`;
      view.style.maskImage = `${iris(target.left)}, ${iris(target.right)}`;
    } else {
      view.style.maskImage = '';
    }
  }

  render(reverse ? 1 : 0);
  const start = performance.now();
  await new Promise(resolve => {
    function frame(now) {
      const elapsed = clamp((now - start) / duration);
      render(reverse ? 1 - elapsed : elapsed);
      if (elapsed < 1) requestAnimationFrame(frame);
      else resolve();
    }
    requestAnimationFrame(frame);
  });
  if (reverse) {
    view.hidden = true;
    dockQuest(quest, renderer);
  } else {
    canvas.hidden = true;
  }
  quest.style.animationPlayState = '';
  view.style.maskImage = '';
  view.style.opacity = '';
}

export function setupHeadsetView(introFinished) {
  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  const quest = hero.querySelector('.hardware-quest-3');
  const view = document.querySelector('.headset-view');
  const image = view.querySelector('img');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const rendererReady = import('./quest-model.js')
    .then(module => module.createQuestRenderer())
    .catch(() => null)
    .then(renderer => renderer ?? createQuestAtlas())
    .catch(() => null);
  let heroReady = false;
  let scene = 'hero';
  let lastWheel = -Infinity;
  let wheelStartedDuringIntro = false;
  let touchStart;
  introFinished.then(() => { heroReady = true; });
  rendererReady.then(renderer => {
    if (!renderer) {
      quest.classList.add('is-static');
      return;
    }
    renderer.canvas.setAttribute('aria-hidden', 'true');
    dockQuest(quest, renderer);
    new ResizeObserver(() => {
      if (scene === 'hero') dockQuest(quest, renderer);
    }).observe(quest);
  });

  async function enter() {
    if (!heroReady || scene !== 'hero') return;
    scene = 'entering';
    try {
      await image.decode();
    } catch {
      scene = 'hero';
      return;
    }

    root.classList.add('headset-active');
    if (!reducedMotion.matches) {
      const renderer = await rendererReady;
      if (renderer) await playQuestTransition(quest, view, image, renderer);
    }
    view.hidden = false;
    hero.inert = true;
    view.focus({ preventScroll: true });
    scene = 'headset';
  }

  async function exit() {
    if (scene !== 'headset') return;
    scene = 'leaving';
    const renderer = await rendererReady;
    if (renderer) {
      if (reducedMotion.matches) dockQuest(quest, renderer);
      else await playQuestTransition(quest, view, image, renderer, true);
    }
    view.hidden = true;
    hero.inert = false;
    root.classList.remove('headset-active');
    hero.focus({ preventScroll: true });
    scene = 'hero';
  }

  addEventListener('wheel', event => {
    if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    // Trackpad momentum from a gesture that started during the intro is still part of that gesture.
    if (event.timeStamp - lastWheel > 160) wheelStartedDuringIntro = !heroReady;
    lastWheel = event.timeStamp;
    if (wheelStartedDuringIntro) return;
    if (event.deltaY > 0) enter();
    else exit();
  }, { passive: true });

  addEventListener('touchstart', event => {
    touchStart = heroReady && event.touches.length === 1 ? event.touches[0] : null;
  }, { passive: true });

  addEventListener('touchcancel', () => { touchStart = null; }, { passive: true });

  addEventListener('touchend', event => {
    const end = event.changedTouches[0];
    const start = touchStart;
    touchStart = null;
    if (!start || end.identifier !== start.identifier) return;
    const dx = start.clientX - end.clientX;
    const dy = start.clientY - end.clientY;
    if (Math.abs(dy) < 12 || Math.abs(dy) <= Math.abs(dx)) return;
    if (dy > 0) enter();
    else exit();
  }, { passive: true });

  addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    const forward = event.key === 'ArrowDown' || event.key === 'PageDown' || (event.key === ' ' && !event.shiftKey);
    const back = event.key === 'Escape' || event.key === 'ArrowUp' || event.key === 'PageUp' || (event.key === ' ' && event.shiftKey);
    if (forward && heroReady && scene === 'hero') {
      event.preventDefault();
      enter();
    } else if (back && scene === 'headset') {
      event.preventDefault();
      exit();
    }
  });
}
