import { lensAlignment } from './lens-geometry.js';
import { createMenuFallback } from './vr-menu-fallback.js';
import { createProjectPage } from './project-page.js';
import { isZoomPanel } from './project-lists.js';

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
  const browser = document.querySelector('.browser');
  const enterButton = hero.querySelector('.enter-vr');
  const atBottom = () => hero.scrollTop + hero.clientHeight >= hero.scrollHeight - 1;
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
  let wheelGestureHandled = false;
  let touchStart;
  const menu = document.querySelector('.vr-menu');
  const loading = view.querySelector('.vr-loading');
  loading.querySelector('button').addEventListener('click', showDirect);
  const touchLayout = matchMedia('(max-width: 760px), (orientation: portrait), (pointer: coarse)');
  const phoneLayout = matchMedia('(pointer: coarse) and (max-width: 760px), (pointer: coarse) and (max-width: 960px) and (max-height: 500px)');
  const tip = view.querySelector('.desktop-tip');
  let tipTimer;
  function hideTip() {
    clearTimeout(tipTimer);
    tip.hidden = true;
  }
  tip.querySelector('button').addEventListener('click', () => {
    hideTip();
    view.focus({ preventScroll: true });
  });
  let direct = false;
  let flatMenu;
  // Keep taps in the same coordinate space as their labels. On phones the
  // headset still turns, then we move into one lens with real HTML controls.
  async function showDirect() {
    loading.hidden = true;
    scene = 'switching';
    direct = true;
    menu.hidden = true;
    flatMenu ??= createMenuFallback({ view, exit });
    // Hold the headset view briefly and finish moving through the right lens
    // before showing the controls. Context loss can leave us already zoomed.
    if (image.style.transform || reducedMotion.matches) project.show();
    else await project.play(false, { direct: true });
    flatMenu.show(!touchLayout.matches && vrLoadFinished && !vr);
    if (phoneLayout.matches) {
      tip.hidden = false;
      clearTimeout(tipTimer);
      tipTimer = setTimeout(() => {
        if (!tip.contains(document.activeElement)) hideTip();
      }, 7000);
    }
    scene = 'headset';
  }
  // The artwork zooms into the right lens; the 3D menu zooms with it and swaps its words part-way to the
  // project list or the Experience timeline.
  let activeList = 'projects';
  const project = createProjectPage({
    image,
    onZoom(state) {
      if (!vr || direct) return;
      vr.setZoom(state, activeList);
      vr.setContent(state && state.progress >= 0.4 ? activeList : 'menu');
    },
  });
  let vr = null;
  let vrReady;
  let vrLoadFinished = false;
  introFinished.then(() => { heroReady = true; });
  function prepareScene() {
    if (touchLayout.matches) return;
    vrReady ??= import('./vr-scene.js')
      .then(module => module.createVRScene({ view, image, menu, onLost: handleVRLost }))
      .then(instance => { vr = instance; })
      .catch(error => { console.warn('Using the direct menu:', error.message); })
      .finally(() => { vrLoadFinished = true; });
  }
  prepareScene();
  touchLayout.addEventListener('change', () => {
    if (!touchLayout.matches) prepareScene();
    else if (scene === 'headset' && !direct) showMenu();
  });
  rendererReady.then(renderer => {
    if (!renderer) return;
    renderer.canvas.setAttribute('aria-hidden', 'true');
    dockQuest(quest, renderer);
    quest.classList.add('model-ready');
    new ResizeObserver(() => {
      if (scene === 'hero') dockQuest(quest, renderer);
    }).observe(quest);
  });

  // An explicit click during the portrait intro waits for its last frame.
  enterButton.addEventListener('click', () => introFinished.then(enter));
  async function enter() {
    if (!heroReady || scene !== 'hero' || browser.open) return;
    scene = 'entering';
    hero.inert = true;
    try {
      await image.decode();
    } catch {
      hero.inert = false;
      scene = 'hero';
      return;
    }

    root.classList.add('headset-active');
    if (!reducedMotion.matches) {
      const renderer = await rendererReady;
      if (renderer) await playQuestTransition(quest, view, image, renderer);
    }
    view.hidden = false;
    view.focus({ preventScroll: true });
    scene = 'headset';
    showMenu();
  }

  async function showMenu() {
    if (touchLayout.matches) {
      scene = 'switching';
      await vr?.stop();
      return showDirect();
    }
    if (!vrLoadFinished) {
      // Allow a cold network load to finish while giving visitors a way to browse immediately.
      const showLoading = setTimeout(() => {
        if (scene === 'headset' && !direct) loading.hidden = false;
      }, 700);
      let deadline;
      await Promise.race([vrReady, new Promise(resolve => { deadline = setTimeout(resolve, 15000); })]);
      clearTimeout(showLoading);
      clearTimeout(deadline);
      loading.hidden = true;
    }
    if (scene !== 'headset' || direct) return;
    if (!vr || touchLayout.matches) return showDirect();
    menu.hidden = false;
    try {
      vr.start();
    } catch {
      handleVRLost();
    }
  }

  function handleVRLost() {
    vr = null;
    if (scene === 'headset' || scene === 'projects') {
      scene = 'headset';
      showDirect();
    }
  }

  async function hideMenu() {
    hideTip();
    loading.hidden = true;
    if (direct) {
      flatMenu.hide();
      if (reducedMotion.matches) project.hide();
      else await project.play(true, { direct: true });
      direct = false;
    } else if (vr) await vr.stop();
    menu.hidden = true;
  }

  async function openProject(listId) {
    if (scene !== 'headset') return;
    scene = 'opening';
    activeList = listId;
    if (reducedMotion.matches) project.show();
    else await project.play(false);
    scene = 'projects';
    if (!vr) handleVRLost();
  }

  async function closeProject() {
    if (scene !== 'projects') return;
    scene = 'closing';
    if (reducedMotion.matches) project.hide();
    else await project.play(true);
    scene = 'headset';
    view.focus({ preventScroll: true });
    showMenu();
  }

  document.addEventListener('portfolio:menu-select', event => {
    if (direct) return;
    if (isZoomPanel(event.detail?.id)) openProject(event.detail.id);
    else if (event.detail?.id === 'back') closeProject();
  });

  async function exit() {
    if (scene === 'projects') {
      // Inside a project's pages, "back" goes to the list (or the Experience timeline) it came from first.
      if (vr?.stepBack?.()) return;
      return closeProject();
    }
    if (scene !== 'headset') return;
    scene = 'leaving';
    await hideMenu();
    const renderer = await rendererReady;
    if (renderer) {
      if (reducedMotion.matches) dockQuest(quest, renderer);
      else await playQuestTransition(quest, view, image, renderer, true);
    }
    view.hidden = true;
    hero.inert = false;
    root.classList.remove('headset-active');
    enterButton.focus({ preventScroll: true });
    scene = 'hero';
  }

  addEventListener('wheel', event => {
    if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    // Trackpad momentum from a gesture that started during the intro is still part of that gesture.
    if (event.timeStamp - lastWheel > 160) {
      wheelStartedDuringIntro = !heroReady;
      wheelGestureHandled = false;
    }
    lastWheel = event.timeStamp;
    // Let the dialog and very short screens scroll normally, including their momentum.
    if (browser.open || (scene === 'hero' && !atBottom()) ||
        (direct && event.target.closest?.('.xr-hub')?.scrollTop > 0)) wheelGestureHandled = true;
    if (wheelStartedDuringIntro) return;
    // One scroll gesture (momentum included) triggers at most one step, so closing Projects can't
    // also leave the headset.
    if (wheelGestureHandled) return;
    wheelGestureHandled = true;
    // In the Projects list or a project, scrolling turns pages; scrolling up on the first page steps back.
    if (scene === 'projects' && vr?.scrollPage?.(event.deltaY > 0 ? 1 : -1)) return;
    if (event.deltaY > 0) enter();
    else exit();
  }, { passive: true });

  addEventListener('touchstart', event => {
    const touch = event.touches[0];
    if (direct && event.target.closest('.xr-hub')?.scrollTop > 0) return;
    touchStart = heroReady && !browser.open && (scene !== 'hero' || atBottom()) && event.touches.length === 1
      ? { identifier: touch.identifier, clientX: touch.clientX, clientY: touch.clientY, time: event.timeStamp }
      : null;
  }, { passive: true });

  addEventListener('touchcancel', () => {
    touchStart = null;
    delete root.dataset.vrGrab;
  }, { passive: true });

  addEventListener('touchend', event => {
    const end = event.changedTouches[0];
    const start = touchStart;
    touchStart = null;
    // A finger that grabbed the resume page was scrolling it, not flicking out (vr-scene sets the flag;
    // pointerup runs before touchend, so it is cleared here).
    const grabbed = Boolean(root.dataset.vrGrab);
    delete root.dataset.vrGrab;
    if (!start || end.identifier !== start.identifier) return;
    const dx = start.clientX - end.clientX;
    const dy = start.clientY - end.clientY;
    // A flick out of VR can suppress the next synthetic click on mobile.
    // Handle an actual tap here too. The scene guard ignores duplicate clicks.
    if (scene === 'hero' && enterButton.contains(event.target) && Math.hypot(dx, dy) < 12) {
      enter();
      return;
    }
    if (scene === 'headset' || scene === 'projects') {
      // Inside the headset a press-and-drag aims the controller, so only a quick downward flick leaves.
      const elapsed = Math.max(1, event.timeStamp - start.time);
      const flick = dy < -70 && Math.abs(dy) > Math.abs(dx) * 1.5 && elapsed < 220 && -dy / elapsed > 0.6;
      if (flick && !root.dataset.vrAiming && !grabbed) exit();
      return;
    }
    if (Math.abs(dy) < 12 || Math.abs(dy) <= Math.abs(dx)) return;
    if (dy > 0) enter();
  }, { passive: true });

  addEventListener('keydown', event => {
    if (browser.open) return;
    if (direct && event.key !== 'Escape' && event.target.closest?.('a,button')) return;
    // Typing in Contact's message fields: keys are words, not navigation. Escape leaves the field first.
    if (event.target instanceof HTMLElement && event.target.matches('textarea, input')) {
      if (event.key === 'Escape' && !event.isComposing) {
        event.preventDefault();
        view.focus({ preventScroll: true });
      }
      return;
    }
    if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    // On the resume, Up / Down scroll the sheet first (Up at its top still goes back).
    if (scene === 'projects' && ['ArrowDown', 'PageDown', 'ArrowUp', 'PageUp'].includes(event.key)) {
      const step = event.key === 'ArrowDown' || event.key === 'PageDown' ? 1 : -1;
      if (vr?.scrollSheet?.(step)) {
        event.preventDefault();
        return;
      }
    }
    const forward = event.key === 'ArrowDown' || event.key === 'PageDown' || (event.key === ' ' && !event.shiftKey);
    const back = event.key === 'Escape' || event.key === 'ArrowUp' || event.key === 'PageUp' || (event.key === ' ' && event.shiftKey);
    if (forward && heroReady && scene === 'hero') {
      if (!atBottom()) return;
      event.preventDefault();
      enter();
    } else if (back && (scene === 'headset' || scene === 'projects')) {
      event.preventDefault();
      exit();
    }
  });
}
