import {
  AddEquation,
  CanvasTexture,
  CustomBlending,
  CylinderGeometry,
  DirectionalLight,
  Euler,
  Group,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  NoColorSpace,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Scene,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  ZeroFactor,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LENS, lensRects } from './lens-geometry.js';

// The VR menu: a floating glass panel and a Quest 3 Touch Plus controller rendered once per lens
// (true stereo, off-axis cameras that agree on the panel plane). The pointer aims the controller;
// the ray, hover and click all come from where the pointer is inside a lens.

const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const PANEL_DISTANCE = 2;
const PANEL_Y = 0.06;
const FOV = 38;
const HALF_EYE = 0.034; // half the eye separation, in world units (the panel is 2 units away)
const HAND = new Vector3(0.2, -0.1, -0.95);
const tune = { scale: 3.1 };
const CONTROLLER_TILT = 0.5; // top face leans toward the viewer, like a controller held in a hand
const RAY_ORIGIN = new Vector3(-0.004, 0.031, -0.046); // front of the controller, in hand space (after the tilt)
const RAY_DIRECTION = new Vector3(0, 0, -1); // the ray leaves straight ahead of the hand, a little below the body's axis
const DEFAULT_AIM = { u: -0.18, v: 0.05 };
const TAN_HALF_FOV = Math.tan(MathUtils.degToRad(FOV / 2));

const LAYOUTS = {
  wide: { width: 1.16, height: 0.74, columns: 3, rows: 2, header: 0.16 },
  tall: { width: 0.92, height: 1.12, columns: 2, rows: 3, header: 0.15 },
};

// ---- Canvas drawn textures ------------------------------------------------------------------------

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function makeTexture(width, height, draw, data = false) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  draw(canvas.getContext('2d'), canvas.width, canvas.height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = data ? NoColorSpace : SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function spacedText(ctx, text, x, y, spacing, align = 'left') {
  if ('letterSpacing' in ctx) {
    ctx.letterSpacing = `${spacing}px`;
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    ctx.letterSpacing = '0px';
    return;
  }
  ctx.textAlign = 'left';
  const total = [...text].reduce((sum, ch) => sum + ctx.measureText(ch).width + spacing, -spacing);
  let cursor = align === 'right' ? x - total : align === 'center' ? x - total / 2 : x;
  for (const ch of text) {
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + spacing;
  }
}

function drawPanel(ctx, w, h, layout, content) {
  const radius = h * (layout.height > 1 ? 0.05 : 0.075);
  roundedRect(ctx, 3, 3, w - 6, h - 6, radius);
  const body = ctx.createLinearGradient(0, 0, 0, h);
  body.addColorStop(0, 'rgba(38, 47, 68, 0.80)');
  body.addColorStop(1, 'rgba(11, 15, 27, 0.86)');
  ctx.fillStyle = body;
  ctx.fill();
  ctx.save();
  ctx.clip();
  const sheen = ctx.createLinearGradient(0, 0, 0, h * 0.4);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.10)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h * 0.4);
  ctx.restore();
  roundedRect(ctx, 3, 3, w - 6, h - 6, radius);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.stroke();

  const headerHeight = (layout.header / layout.height) * h;
  const pad = (0.06 / layout.width) * w;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${headerHeight * 0.30}px ${FONT}`;
  spacedText(ctx, content.title, pad, headerHeight * 0.55, headerHeight * 0.05);
  if (layout.width > 1 && content.subtitle) {
    ctx.fillStyle = 'rgba(190, 210, 255, 0.62)';
    ctx.font = `600 ${headerHeight * 0.24}px ${FONT}`;
    spacedText(ctx, content.subtitle, w - pad, headerHeight * 0.55, headerHeight * 0.04, 'right');
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(pad, headerHeight * 0.98, w - pad * 2, 2);
}

const ICONS = {
  projects(ctx) {
    for (const [x, y] of [[-0.8, -0.8], [0.08, -0.8], [-0.8, 0.08], [0.08, 0.08]]) {
      roundedRect(ctx, x, y, 0.72, 0.72, 0.16);
      ctx.stroke();
    }
  },
  about(ctx) {
    ctx.beginPath();
    ctx.arc(0, -0.38, 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 1.0, 0.8, Math.PI * 1.17, Math.PI * 1.83);
    ctx.stroke();
  },
  skills(ctx) {
    ctx.beginPath();
    ctx.moveTo(0.18, -0.9);
    ctx.lineTo(-0.5, 0.12);
    ctx.lineTo(-0.06, 0.12);
    ctx.lineTo(-0.18, 0.9);
    ctx.lineTo(0.5, -0.16);
    ctx.lineTo(0.06, -0.16);
    ctx.closePath();
    ctx.stroke();
  },
  experience(ctx) {
    roundedRect(ctx, -0.85, -0.38, 1.7, 1.12, 0.16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-0.34, -0.38);
    ctx.lineTo(-0.34, -0.7);
    ctx.lineTo(0.34, -0.7);
    ctx.lineTo(0.34, -0.38);
    ctx.moveTo(-0.85, 0.08);
    ctx.lineTo(0.85, 0.08);
    ctx.stroke();
  },
  contact(ctx) {
    roundedRect(ctx, -0.9, -0.58, 1.8, 1.2, 0.14);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-0.9, -0.5);
    ctx.lineTo(0, 0.15);
    ctx.lineTo(0.9, -0.5);
    ctx.stroke();
  },
  resume(ctx) {
    ctx.beginPath();
    ctx.moveTo(-0.6, -0.9);
    ctx.lineTo(0.14, -0.9);
    ctx.lineTo(0.6, -0.44);
    ctx.lineTo(0.6, 0.9);
    ctx.lineTo(-0.6, 0.9);
    ctx.closePath();
    ctx.moveTo(0.14, -0.9);
    ctx.lineTo(0.14, -0.44);
    ctx.lineTo(0.6, -0.44);
    ctx.moveTo(-0.3, 0.02);
    ctx.lineTo(0.3, 0.02);
    ctx.moveTo(-0.3, 0.3);
    ctx.lineTo(0.3, 0.3);
    ctx.moveTo(-0.3, 0.58);
    ctx.lineTo(0.1, 0.58);
    ctx.stroke();
  },
};

function drawButton(ctx, w, h, { id, icon, label, kind }, hovered) {
  const compact = kind === 'back';
  const radius = compact ? h / 2 : Math.min(w, h) * 0.2;
  const inset = hovered ? 4 : 3;
  ctx.save();
  if (hovered) {
    ctx.shadowColor = 'rgba(120, 175, 255, 0.85)';
    ctx.shadowBlur = h * 0.1;
  }
  roundedRect(ctx, inset, inset, w - inset * 2, h - inset * 2, radius);
  ctx.fillStyle = hovered ? 'rgba(104, 150, 255, 0.34)' : 'rgba(255, 255, 255, 0.075)';
  ctx.fill();
  ctx.restore();
  roundedRect(ctx, inset, inset, w - inset * 2, h - inset * 2, radius);
  ctx.lineWidth = hovered ? 4 : 2.5;
  ctx.strokeStyle = hovered ? 'rgba(176, 208, 255, 0.98)' : 'rgba(255, 255, 255, 0.15)';
  ctx.stroke();

  if (compact) {
    ctx.fillStyle = hovered ? '#ffffff' : 'rgba(240, 245, 255, 0.92)';
    ctx.font = `700 ${h * 0.4}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w / 2, h * 0.53);
    return;
  }
  const iconSize = Math.min(w, h) * 0.17;
  ctx.save();
  ctx.translate(w / 2, h * 0.40);
  ctx.scale(iconSize, iconSize);
  ctx.lineWidth = 0.15;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = hovered ? '#ffffff' : 'rgba(235, 242, 255, 0.86)';
  ICONS[icon ?? id]?.(ctx);
  ctx.restore();

  let size = h * 0.14;
  ctx.font = `700 ${size}px ${FONT}`;
  while (size > 8 && ctx.measureText(label).width > w * 0.84) {
    size -= 1;
    ctx.font = `700 ${size}px ${FONT}`;
  }
  ctx.fillStyle = hovered ? '#ffffff' : 'rgba(240, 245, 255, 0.92)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, h * 0.79);
}

function makeRayAlpha() {
  // Brightest at the controller tip, fading toward the far end.
  return makeTexture(4, 64, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, '#555');
    gradient.addColorStop(1, '#fff');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  }, true);
}

function makeCursorTexture() {
  return makeTexture(96, 96, (ctx, w, h) => {
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.34, 0, Math.PI * 2);
    ctx.lineWidth = w * 0.09;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.1, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  });
}

// What the panel shows. The first panel is the main menu; clicking Projects swaps in the projects panel.
const ICON_CYCLE = ['projects', 'skills', 'experience', 'about', 'contact', 'resume'];
const PROJECT_CARDS = ICON_CYCLE.map((icon, index) => ({ id: `project-${index + 1}`, label: `Project 0${index + 1}`, icon }));

// ---- Scene ----------------------------------------------------------------------------------------

export async function createVRScene({ view, image, menu, onLost }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'vr-stage';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.hidden = true;
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!context) throw new Error('WebGL unavailable');
  const renderer = new WebGLRenderer({ canvas, context, alpha: true });
  renderer.autoClear = false;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  const gltf = await new GLTFLoader().loadAsync('/models/quest-3-touch-plus-right.glb').catch(error => {
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  });
  view.append(canvas);

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const menuDefs = [...menu.querySelectorAll('button[data-id]')].map(button => ({ id: button.dataset.id, label: button.textContent.trim() }));
  const CONTENT = {
    menu: { title: 'JAYESH FATNANI', subtitle: 'PORTFOLIO', items: menuDefs },
    projects: { title: 'PROJECTS', subtitle: '', back: true, items: PROJECT_CARDS },
  };
  let items = [];
  let contentId = 'menu';
  let builtContent = '';

  // Swap what the panel offers, keeping the real (visually hidden) buttons in step for keyboards.
  function applyContent(id) {
    contentId = id;
    builtContent = ''; // the panel meshes belong to the old items; rebuild on the next layout
    const content = CONTENT[id];
    const defs = content.back ? [...content.items, { id: 'back', label: '‹  Back', kind: 'back' }] : content.items;
    items = defs.map(def => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.id = def.id;
      button.textContent = def.kind === 'back' ? 'Back' : def.label;
      return { ...def, button, hover: 0, press: 0 };
    });
    menu.replaceChildren(...items.map(item => item.button));
  }

  const scene = new Scene();
  const environment = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = environment.fromScene(room, 0.04).texture;
  room.dispose();
  environment.dispose();
  scene.environmentIntensity = 0.55;
  const key = new DirectionalLight(0xfff4e6, 0.9);
  key.position.set(-2, 3, 2);
  scene.add(key);

  const leftEye = new PerspectiveCamera(FOV, 1.2, 0.05, 20);
  const rightEye = new PerspectiveCamera(FOV, 1.2, 0.05, 20);

  // The lens shape is cut out in WebGL, not with a CSS clip-path: while the lens zooms, an animated CSS
  // path would be re-rasterised every frame. This erases everything outside the lens (a superellipse
  // that touches its viewport's edges), so the mask is the same for every eye and every zoom.
  const maskScene = new Scene();
  const maskCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  {
    const exponent = 2 / LENS.power;
    const steps = 128;
    const hole = new Shape();
    for (let i = 0; i < steps; i++) {
      const angle = (i / steps) * Math.PI * 2;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const x = Math.sign(c) * Math.abs(c) ** exponent;
      const y = Math.sign(s) * Math.abs(s) ** exponent;
      if (i) hole.lineTo(x, y);
      else hole.moveTo(x, y);
    }
    const ring = new Shape();
    ring.moveTo(-1.02, -1.02);
    ring.lineTo(1.02, -1.02);
    ring.lineTo(1.02, 1.02);
    ring.lineTo(-1.02, 1.02);
    ring.holes.push(hole);
    const eraser = new Mesh(
      new ShapeGeometry(ring),
      new MeshBasicMaterial({
        blending: CustomBlending,
        blendEquation: AddEquation,
        blendSrc: ZeroFactor,
        blendDst: ZeroFactor,
        blendSrcAlpha: ZeroFactor,
        blendDstAlpha: ZeroFactor,
        depthTest: false,
        depthWrite: false,
      }),
    );
    eraser.frustumCulled = false;
    maskScene.add(eraser);
  }

  // -- Panel
  const panelGroup = new Group();
  panelGroup.position.set(0, PANEL_Y, -PANEL_DISTANCE);
  scene.add(panelGroup);
  const cursor = new Mesh(
    new PlaneGeometry(0.075, 0.075),
    new MeshBasicMaterial({ map: makeCursorTexture(), transparent: true, depthWrite: false, opacity: 0 }),
  );
  cursor.renderOrder = 6;
  panelGroup.add(cursor);

  let layoutName = '';
  let layout = LAYOUTS.wide;
  let panelBaseY = PANEL_Y;
  let panelParts = [];
  const buttonRects = []; // panel-local rectangles for hit testing

  function disposePanel() {
    for (const part of panelParts) {
      part.parent?.remove(part);
      part.geometry.dispose();
      for (const material of [].concat(part.material)) {
        material.map?.dispose();
        material.dispose();
      }
    }
    panelParts = [];
    buttonRects.length = 0;
  }

  function buildPanel(name) {
    disposePanel();
    layoutName = name;
    builtContent = contentId;
    const content = CONTENT[contentId];
    layout = LAYOUTS[name];
    const baseWidth = 1024;
    const background = new Mesh(
      new PlaneGeometry(layout.width, layout.height),
      new MeshBasicMaterial({
        map: makeTexture(baseWidth, baseWidth * layout.height / layout.width, (ctx, w, h) => drawPanel(ctx, w, h, layout, content)),
        transparent: true,
        depthWrite: false,
      }),
    );
    background.renderOrder = 1;
    background.userData.opacity = 1;
    panelGroup.add(background);
    panelParts.push(background);

    const pad = 0.06;
    const gap = layout.columns === 3 ? 0.045 : 0.05;
    const gridWidth = layout.width - pad * 2;
    const gridHeight = layout.height - layout.header - pad * 0.8 - gap * 0.5;
    const buttonWidth = (gridWidth - gap * (layout.columns - 1)) / layout.columns;
    const buttonHeight = (gridHeight - gap * (layout.rows - 1)) / layout.rows;
    const top = layout.height / 2 - layout.header - gap * 0.5;
    let cardIndex = 0;
    items.forEach(item => {
      const make = (hovered, order, width, height) => {
        const textureWidth = 320;
        const mesh = new Mesh(
          new PlaneGeometry(width, height),
          new MeshBasicMaterial({
            map: makeTexture(textureWidth, textureWidth * height / width, (ctx, w, h) => drawButton(ctx, w, h, item, hovered)),
            transparent: true,
            depthWrite: false,
          }),
        );
        mesh.renderOrder = order;
        panelGroup.add(mesh);
        panelParts.push(mesh);
        return mesh;
      };
      if (item.kind === 'back') {
        // The back pill sits in the header, right-aligned.
        const w = layout.width > 1 ? 0.25 : 0.22;
        const h = 0.085;
        const x = layout.width / 2 - pad - w / 2;
        const y = layout.height / 2 - layout.header * 0.55;
        item.idle = make(false, 2, w, h);
        item.glow = make(true, 3, w, h);
        item.base = new Vector3(x, y, 0.012);
        item.rect = { x, y, w, h };
        buttonRects.push(item.rect);
        return;
      }
      const index = cardIndex++;
      const column = index % layout.columns;
      const row = Math.floor(index / layout.columns);
      const x = -layout.width / 2 + pad + buttonWidth / 2 + column * (buttonWidth + gap);
      const y = top - buttonHeight / 2 - row * (buttonHeight + gap);
      item.idle = make(false, 2, buttonWidth, buttonHeight);
      item.glow = make(true, 3, buttonWidth, buttonHeight);
      item.base = new Vector3(x, y, 0.012);
      item.rect = { x, y, w: buttonWidth, h: buttonHeight };
      buttonRects.push(item.rect);
    });
  }

  // -- Controller
  const hand = new Group();
  hand.position.copy(HAND);
  scene.add(hand);
  const model = gltf.scene;
  // The ray leaves from the most forward part of the controller body, found from its own vertices.
  model.updateMatrixWorld(true);
  const body = model.getObjectByName('controller_mesh');
  if (body?.geometry?.attributes?.position) {
    const positions = body.geometry.attributes.position;
    const points = [];
    for (let i = 0; i < positions.count; i++) points.push(new Vector3().fromBufferAttribute(positions, i).applyMatrix4(body.matrixWorld));
    const front = Math.min(...points.map(point => point.z));
    const tipPoints = points.filter(point => point.z < front + 0.006);
    const center = tipPoints.reduce((sum, point) => sum.add(point), new Vector3()).divideScalar(tipPoints.length);
    RAY_ORIGIN.copy(center).applyEuler(new Euler(CONTROLLER_TILT, 0, 0));
  }
  model.scale.setScalar(tune.scale);
  model.rotation.x = CONTROLLER_TILT;
  hand.add(model);
  const controllerMaterials = [];
  model.traverse(object => {
    if (!object.isMesh) return;
    for (const material of [].concat(object.material)) {
      material.envMapIntensity = 0.55;
      material.transparent = true;
      controllerMaterials.push(material);
    }
  });
  const trigger = (() => {
    const value = model.getObjectByName('xr_standard_trigger_pressed_value');
    const min = model.getObjectByName('xr_standard_trigger_pressed_min');
    const max = model.getObjectByName('xr_standard_trigger_pressed_max');
    if (!value || !min || !max) return null;
    return {
      value,
      minPosition: min.position.clone(),
      maxPosition: max.position.clone(),
      minRotation: min.quaternion.clone(),
      maxRotation: max.quaternion.clone(),
    };
  })();

  // -- Ray
  const rayGeometry = new CylinderGeometry(0.0034, 0.0034, 1, 8, 1, true);
  rayGeometry.rotateX(Math.PI / 2);
  rayGeometry.translate(0, 0, 0.5);
  const rayMaterial = new MeshBasicMaterial({
    color: 0xd6e6ff,
    alphaMap: makeRayAlpha(),
    transparent: true,
    depthWrite: false,
    opacity: 0,
  });
  const ray = new Mesh(rayGeometry, rayMaterial);
  ray.renderOrder = 5;
  scene.add(ray);

  // -- State
  const aim = { ...DEFAULT_AIM };
  const aimPoint = new Vector3();
  const tip = new Vector3();
  const hit = new Vector3();
  const local = new Vector3();
  const localTip = new Vector3();
  const targetRotation = new Quaternion();
  const handRotation = new Quaternion();
  const direction = new Vector3();
  let rects = [];
  let running = false;
  let stopping = false;
  let stopResolve = null;
  let presence = 0;
  let frameId = 0;
  let lastTime;
  let hovered = null;
  let focusedItem = null;
  let pressedItem = null;
  let pressValue = 0;
  let pressTarget = 0;
  let rayTarget = 1;
  let rayVisible = 0;
  let time = 0;
  let aimMode = 'mouse';
  const pointer = { x: 0, y: 0, known: false };
  const inverse = new Matrix4();
  const end = new Vector3();
  const eyeViews = [[leftEye, 0], [rightEye, 1]];
  let inBridge = false;
  // The Projects zoom: { u: 0..1 how far the right lens has grown, grow, rects: both lenses as they are now }.
  // Null while the headset is at rest. Supplied by project-page.js, which also zooms the artwork.
  let zoom = null;
  let coverScreen = false; // the zoomed lens fills the whole screen, so no lens shape to cut
  let viewAspect = 1.2;
  let panelFit = 1;
  let handScale = 1;
  const handBase = new Vector3().copy(HAND);
  let lost = false;
  let failsafe = 0;
  let sizeKey = '';
  let touch = null;
  let releaseTimer = 0;
  let rayHoldTimer = 0;

  function layoutScene() {
    const width = innerWidth;
    const height = innerHeight;
    const ratio = Math.min(devicePixelRatio, 2);
    const sizeChanged = `${width}x${height}@${ratio}` !== sizeKey;
    if (sizeChanged) {
      // Resizing clears the canvas, so only do it when something actually changed.
      sizeKey = `${width}x${height}@${ratio}`;
      renderer.setPixelRatio(ratio);
      renderer.setSize(width, height, false);
    }
    // While Projects zooms, the lenses are the artwork's lenses as they currently are on screen; the
    // render viewports and clip shapes follow them, so the panel and controller zoom with the lens.
    const zoomed = Boolean(zoom) && zoom.u > 0;
    const blend = zoomed ? zoom.u : 0;
    rects = zoomed ? zoom.rects : lensRects(image);
    coverScreen = zoomed && zoom.u >= 1;
    viewAspect = rects[1].rx / rects[1].ry;
    const screenAspect = width / height;
    const lensWidth = (zoomed ? rects[1].rx / zoom.grow : rects[1].rx) * 2;
    // Projects content is laid out for the whole screen; the menu for the lens.
    const wanted = contentId !== 'menu' ? (screenAspect > 1.05 ? 'wide' : 'tall') : (lensWidth < 280 ? 'tall' : 'wide');
    if (wanted !== layoutName || builtContent !== contentId) buildPanel(wanted);

    // The panel zooms with the lens, then settles (it only ever shrinks relative to the lens) to about
    // 70% of the screen width so it is not oversized. `fit` converts screen-sized values into the
    // (larger) zoomed viewport's units.
    const halfHeight = TAN_HALF_FOV * PANEL_DISTANCE;
    const fit = height / 2 / rects[1].ry;
    const screenFit = Math.min((halfHeight * screenAspect * 2 * 0.7) / layout.width, (halfHeight * 2 * 0.74) / layout.height);
    panelFit = 1 + (Math.min(1, screenFit * fit) - 1) * blend;
    // The controller eases to a fixed on-screen size, nudged right and down once zoomed.
    const screenHand = screenAspect > 1 ? 0.85 : 0.6;
    handScale = 1 + (screenHand * fit - 1) * blend;
    model.scale.setScalar(tune.scale * handScale);
    const nudge = (0.03 * fit * blend);
    handBase.set(
      HAND.x + ((HAND.x * screenAspect / 1.2) * fit - HAND.x) * blend + nudge * width / height,
      HAND.y + (HAND.y * fit - HAND.y) * blend - nudge,
      HAND.z,
    );
    panelBaseY = PANEL_Y + (layoutName === 'tall' ? 0.07 * (1 - blend) : 0);

    for (const [camera, sign] of [[leftEye, -1], [rightEye, 1]]) {
      const eye = sign * HALF_EYE * (1 - blend);
      camera.aspect = viewAspect;
      camera.position.set(eye, 0, 0);
      camera.updateProjectionMatrix();
      // Off-axis shear: both eyes agree on the panel plane, so only nearer things shift between lenses.
      camera.projectionMatrix.elements[8] = -camera.projectionMatrix.elements[0] * eye / PANEL_DISTANCE;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
  }

  // Pointer position -> where in the (shared) view the user is aiming. Inside a lens the mapping is
  // direct, so the ray ends under the pointer. Across the nose bridge it sweeps smoothly from one
  // edge to the other instead of jumping.
  function setAimFromPointer(x, y) {
    pointer.x = x;
    pointer.y = y;
    pointer.known = true;
    if (!rects.length) return;
    const [a, b] = rects;
    if (zoom && zoom.u > 0) {
      // Zooming into the right lens: it is the only view that matters.
      inBridge = false;
      aim.u = MathUtils.clamp((x - b.cx) / b.rx, -1.15, 1.15);
      aim.v = MathUtils.clamp(-(y - b.cy) / b.ry, -1.15, 1.15);
      return;
    }
    const aRight = a.cx + a.rx;
    const bLeft = b.cx - b.rx;
    let u;
    inBridge = x > aRight && x < bLeft;
    if (x <= aRight) u = (x - a.cx) / a.rx;
    else if (x < bLeft) u = 1 - 2 * ((x - aRight) / (bLeft - aRight));
    else u = (x - b.cx) / b.rx;
    aim.u = MathUtils.clamp(u, -1.15, 1.15);
    aim.v = MathUtils.clamp(-(y - a.cy) / a.ry, -1.15, 1.15);
  }

  function aimAtItem(item) {
    aim.u = (item.rect.x * panelFit) / (TAN_HALF_FOV * PANEL_DISTANCE * viewAspect);
    aim.v = (item.rect.y * panelFit + panelBaseY) / (TAN_HALF_FOV * PANEL_DISTANCE);
  }

  function itemAt(x, y) {
    const pad = 0.014;
    return items.find(({ rect }) => Math.abs(x - rect.x) <= rect.w / 2 + pad && Math.abs(y - rect.y) <= rect.h / 2 + pad) ?? null;
  }

  function select(item) {
    if (stopping || !running) return;
    document.dispatchEvent(new CustomEvent('portfolio:menu-select', { detail: { id: item.id } }));
    item.button.dispatchEvent(new CustomEvent('vr-select', { bubbles: true }));
  }

  function press(down) {
    pressTarget = down ? 1 : 0;
  }

  // -- Input
  const TAP_MS = 260;
  const SLOP = 12;

  function onPointerMove(event) {
    if (event.pointerType === 'touch') {
      if (!touch || touch.id !== event.pointerId) return;
      touch.lastX = event.clientX;
      touch.lastY = event.clientY;
      if (Math.hypot(event.clientX - touch.x, event.clientY - touch.y) > SLOP) touch.moved = true;
      if (touch.aiming) setAimFromPointer(event.clientX, event.clientY);
      return;
    }
    aimMode = 'mouse';
    rayTarget = 1;
    setAimFromPointer(event.clientX, event.clientY);
  }

  function beginTouchAim() {
    if (!touch) return;
    // A fast drag is a flick (headset-view handles leaving); anything slower is aiming.
    const elapsed = Math.max(1, performance.now() - touch.startTime);
    const travel = Math.hypot(touch.lastX - touch.x, touch.lastY - touch.y);
    if (touch.moved && travel / elapsed > 0.6) {
      touch.flick = true;
      return;
    }
    touch.aiming = true;
    document.documentElement.dataset.vrAiming = '1';
    rayTarget = 1;
    setAimFromPointer(touch.lastX, touch.lastY);
  }

  function endTouchAim() {
    delete document.documentElement.dataset.vrAiming;
  }

  function onPointerDown(event) {
    if (stopping) return;
    if (event.pointerType === 'touch') {
      if (touch) return;
      aimMode = 'touch';
      touch = {
        id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY,
        start: event.timeStamp, startTime: performance.now(), aiming: false, moved: false, flick: false, timer: 0,
      };
      setAimFromPointer(event.clientX, event.clientY);
      touch.timer = setTimeout(beginTouchAim, 140);
      return;
    }
    if (event.button !== 0) return;
    aimMode = 'mouse';
    rayTarget = 1;
    setAimFromPointer(event.clientX, event.clientY);
    updateHover();
    pressedItem = hovered;
    press(true);
  }

  function onPointerUp(event) {
    if (event.pointerType === 'touch') {
      if (!touch || touch.id !== event.pointerId) return;
      clearTimeout(touch.timer);
      const { aiming, moved, flick, start, x, y } = touch;
      touch = null;
      endTouchAim();
      if (stopping) return;
      if (moved || flick || event.timeStamp - start > TAP_MS) {
        // End of a hold-and-drag (or a flick, or a long press): the ray fades, nothing is selected.
        if (aiming) rayTarget = 0;
        return;
      }
      // A quick tap, even one that lingered past the aim delay: aim there, pull the trigger, flash the ray.
      rayTarget = 1;
      setAimFromPointer(x, y);
      updateHover();
      const item = hovered;
      press(true);
      clearTimeout(releaseTimer);
      releaseTimer = setTimeout(() => press(false), 110);
      clearTimeout(rayHoldTimer);
      rayHoldTimer = setTimeout(() => { if (!touch?.aiming) rayTarget = 0; }, 650);
      if (item) select(item);
      return;
    }
    if (event.button !== 0) return;
    const item = pressedItem;
    pressedItem = null;
    press(false);
    updateHover();
    if (item && item === hovered) select(item);
  }

  function onPointerCancel(event) {
    if (event.pointerType !== 'touch') {
      pressedItem = null;
      press(false);
      return;
    }
    if (!touch || touch.id !== event.pointerId) return;
    clearTimeout(touch.timer);
    touch = null;
    endTouchAim();
    rayTarget = 0;
  }

  function releaseEverything() {
    pressedItem = null;
    press(false);
    if (touch) {
      clearTimeout(touch.timer);
      touch = null;
      endTouchAim();
      rayTarget = 0;
    }
  }

  const onFocusIn = event => {
    const item = items.find(entry => entry.button === event.target);
    if (!item) return;
    focusedItem = item;
    aimMode = 'keyboard';
    rayTarget = 1;
    aimAtItem(item);
  };
  const onFocusOut = event => {
    if (focusedItem?.button === event.target) focusedItem = null;
  };
  const onMenuClick = event => {
    const item = items.find(entry => entry.button === event.target);
    if (!item || event.detail !== 0) return; // pointer clicks are handled above; this is Enter or Space
    focusedItem = item;
    aimMode = 'keyboard';
    aimAtItem(item);
    press(true);
    clearTimeout(releaseTimer);
    releaseTimer = setTimeout(() => press(false), 110);
    select(item);
  };
  const onMenuKey = event => {
    const index = items.findIndex(entry => entry.button === event.target);
    if (index < 0) return;
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: layout.columns, ArrowUp: -layout.columns }[event.key];
    if (!step) return;
    const next = items[index + step];
    if (!next) return; // let ArrowUp on the top row fall through to the global "leave" shortcut
    event.preventDefault();
    next.button.focus({ preventScroll: true });
  };

  function updateHover() {
    // Intent follows the pointer immediately; the controller and ray catch up a moment later.
    const half = TAN_HALF_FOV * PANEL_DISTANCE;
    aimPoint.set(aim.u * half * viewAspect, aim.v * half, -PANEL_DISTANCE);
    panelGroup.updateMatrixWorld(true);
    inverse.copy(panelGroup.matrixWorld).invert();
    localTip.copy(tip).applyMatrix4(inverse);
    local.copy(aimPoint).applyMatrix4(inverse);
    const travel = localTip.z - local.z;
    const along = Math.abs(travel) < 1e-6 ? 0 : localTip.z / travel;
    hit.set(
      localTip.x + (local.x - localTip.x) * along,
      localTip.y + (local.y - localTip.y) * along,
      0,
    );
    // The nose bridge between the lenses only moves the ray; it never hovers or selects.
    const idleTouch = aimMode === 'touch' && !touch?.aiming && rayTarget === 0;
    hovered = idleTouch || (inBridge && aimMode !== 'keyboard') ? null : itemAt(hit.x, hit.y);
    if (aimMode === 'keyboard' && focusedItem) hovered = focusedItem;
  }

  function setPresence(target, dt) {
    if (reducedMotion.matches) presence = target;
    else presence += (target - presence) * (1 - Math.exp(-dt * (target ? 9 : 26)));
    if (Math.abs(target - presence) < 0.003) presence = target;
  }

  function updateTip() {
    // Controller sits at the hand position; the tip follows its orientation.
    tip.copy(RAY_ORIGIN).multiplyScalar(tune.scale * handScale).applyQuaternion(handRotation).add(hand.position);
  }

  function frame(now) {
    frameId = requestAnimationFrame(frame);
    if (lost) return;
    try {
      draw(now);
    } catch (error) {
      console.error(error);
      fail();
    }
  }

  function draw(now) {
    const dt = lastTime === undefined ? 1 / 60 : Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    time += dt;
    setPresence(stopping ? 0 : 1, dt);

    // Controller pose and aim
    const sway = reducedMotion.matches ? 0 : 1;
    const slide = (1 - presence) ** 2;
    hand.position.set(handBase.x + 0.35 * slide, handBase.y - 0.32 * slide + Math.sin(time * 1.3) * 0.004 * sway, handBase.z + 0.1 * slide);
    updateTip();
    updateHover();

    const half = TAN_HALF_FOV * PANEL_DISTANCE;
    aimPoint.set(aim.u * half * viewAspect, aim.v * half, -PANEL_DISTANCE);
    direction.copy(aimPoint).sub(tip).normalize();
    targetRotation.setFromUnitVectors(RAY_DIRECTION, direction);
    handRotation.slerp(targetRotation, 1 - Math.exp(-dt * 18));
    hand.quaternion.copy(handRotation);
    hand.updateMatrixWorld(true);
    updateTip();

    // Trigger squeeze
    pressValue += (pressTarget - pressValue) * (1 - Math.exp(-dt * 30));
    if (trigger) {
      trigger.value.position.lerpVectors(trigger.minPosition, trigger.maxPosition, pressValue);
      trigger.value.quaternion.slerpQuaternions(trigger.minRotation, trigger.maxRotation, pressValue);
    }

    // Panel + buttons
    panelGroup.rotation.y = -aim.u * 0.035;
    panelGroup.rotation.x = aim.v * 0.025;
    panelGroup.position.y = panelBaseY + Math.sin(time * 0.9) * 0.006 * sway;
    panelGroup.scale.setScalar(panelFit * (0.94 + 0.06 * presence));
    for (const item of items) {
      const goal = hovered === item ? 1 : 0;
      item.hover += (goal - item.hover) * (1 - Math.exp(-dt * 16));
      const pressed = hovered === item ? pressValue : 0;
      const lift = item.hover * 0.045 - pressed * 0.025;
      const scale = 1 + item.hover * 0.045 - pressed * 0.05;
      for (const mesh of [item.idle, item.glow]) {
        mesh.position.set(item.base.x, item.base.y, item.base.z + lift);
        mesh.scale.setScalar(scale);
      }
      item.idle.material.opacity = presence;
      item.glow.material.opacity = presence * item.hover;
    }
    panelParts[0].material.opacity = presence;

    // Ray + cursor dot
    rayVisible += (rayTarget - rayVisible) * (1 - Math.exp(-dt * 14));
    const visible = presence * rayVisible;
    rayMaterial.opacity = 0.9 * visible;
    cursor.material.opacity = visible;
    ray.visible = visible > 0.01;
    cursor.visible = ray.visible;
    if (ray.visible) {
      panelGroup.updateMatrixWorld(true);
      end.set(hit.x, hit.y, 0.03 + (hovered ? hovered.hover * 0.045 : 0)).applyMatrix4(panelGroup.matrixWorld);
      ray.position.copy(tip);
      ray.lookAt(end);
      ray.scale.set(1, 1, Math.max(0.001, tip.distanceTo(end)));
      cursor.position.set(hit.x, hit.y, 0.03 + (hovered ? hovered.hover * 0.045 : 0) + 0.004);
      cursor.scale.setScalar(hovered ? 0.8 : 1);
    }

    for (const material of controllerMaterials) material.opacity = presence;
    model.visible = presence > 0.01;

    // Render one view per lens.
    renderer.clear();
    const height = innerHeight;
    for (const [camera, index] of eyeViews) {
      const rect = rects[index];
      // A lens that has zoomed off the screen needs no picture.
      if (rect.cx + rect.rx < 0 || rect.cx - rect.rx > innerWidth || rect.cy + rect.ry < 0 || rect.cy - rect.ry > height) continue;
      renderer.setViewport(rect.cx - rect.rx, height - (rect.cy + rect.ry), rect.rx * 2, rect.ry * 2);
      renderer.render(scene, camera);
      if (!coverScreen) renderer.render(maskScene, maskCamera);
    }

    if (stopping && presence === 0) finishStop();
  }

  // The menu broke (an exception in the frame loop, or the GPU context was lost): leave cleanly and
  // let the caller fall back to the flat menu.
  function fail() {
    const wasRunning = running;
    finishStop();
    if (wasRunning) onLost?.();
  }

  function placeHost() {
    if (canvas.parentElement !== view) view.append(canvas);
    view.classList.add('vr-live');
  }

  function restoreHost() {
    view.classList.remove('vr-live');
  }

  function finishStop() {
    clearTimeout(failsafe);
    cancelAnimationFrame(frameId);
    running = false;
    stopping = false;
    canvas.hidden = true;
    restoreHost();
    removeListeners();
    endTouchAim();
    const resolve = stopResolve;
    stopResolve = null;
    resolve?.();
  }

  const resizeObserver = new ResizeObserver(() => { if (running) layoutScene(); });
  const onResize = () => { if (running) layoutScene(); };

  function addListeners() {
    addEventListener('pointermove', onPointerMove, { passive: true });
    addEventListener('pointerdown', onPointerDown, { passive: true });
    addEventListener('pointerup', onPointerUp, { passive: true });
    addEventListener('pointercancel', onPointerCancel, { passive: true });
    addEventListener('resize', onResize);
    addEventListener('blur', releaseEverything);
    document.addEventListener('visibilitychange', releaseEverything);
    menu.addEventListener('focusin', onFocusIn);
    menu.addEventListener('focusout', onFocusOut);
    menu.addEventListener('click', onMenuClick);
    menu.addEventListener('keydown', onMenuKey);
    resizeObserver.observe(image);
  }

  function removeListeners() {
    removeEventListener('pointermove', onPointerMove);
    removeEventListener('pointerdown', onPointerDown);
    removeEventListener('pointerup', onPointerUp);
    removeEventListener('pointercancel', onPointerCancel);
    removeEventListener('resize', onResize);
    removeEventListener('blur', releaseEverything);
    document.removeEventListener('visibilitychange', releaseEverything);
    menu.removeEventListener('focusin', onFocusIn);
    menu.removeEventListener('focusout', onFocusOut);
    menu.removeEventListener('click', onMenuClick);
    menu.removeEventListener('keydown', onMenuKey);
    resizeObserver.disconnect();
    clearTimeout(releaseTimer);
    clearTimeout(rayHoldTimer);
    if (touch) clearTimeout(touch.timer);
    touch = null;
  }

  applyContent('menu');
  buildPanel('wide');
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    if (running) fail();
  });
  // Remember where the pointer is, so the ray is right the moment the menu appears.
  addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || running) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.known = true;
  }, { passive: true });

  return {
    canvas,
    start(options = {}) {
      if (lost) throw new Error('WebGL context lost');
      if (running && !stopping) return;
      if (stopping) {
        stopping = false;
        clearTimeout(failsafe);
        const resolve = stopResolve;
        stopResolve = null;
        resolve?.();
        return;
      }
      try {
        // Everything that can throw happens before the loop and listeners exist.
        applyContent(options.content ?? 'menu');
        canvas.hidden = false;
        placeHost();
        sizeKey = '';
        layoutScene();
        renderer.compile(scene, leftEye);
      } catch (error) {
        canvas.hidden = true;
        throw error;
      }
      running = true;
      presence = 0;
      lastTime = undefined;
      hovered = null;
      focusedItem = null;
      pressedItem = null;
      pressTarget = 0;
      pressValue = 0;
      inBridge = false;
      aim.u = DEFAULT_AIM.u;
      aim.v = DEFAULT_AIM.v;
      aimMode = 'mouse';
      // Touch screens only show the ray while the finger is held.
      rayTarget = matchMedia('(hover: none)').matches ? 0 : 1;
      if (pointer.known && rayTarget) setAimFromPointer(pointer.x, pointer.y);
      addListeners();
      frameId = requestAnimationFrame(frame);
    },
    // Swap what the panel says (e.g. 'menu' <-> 'projects') while it keeps running.
    setContent(id) {
      if (id === contentId || !CONTENT[id]) return;
      applyContent(id);
      hovered = null;
      focusedItem = null;
      pressedItem = null;
      pressTarget = 0;
      if (running) layoutScene();
    },
    // Follow the Projects zoom of the artwork: the panel and controller zoom with the right lens.
    setZoom(state) {
      zoom = state;
      if (!running) return;
      layoutScene();
      if (aimMode === 'mouse' && pointer.known && rayTarget) setAimFromPointer(pointer.x, pointer.y);
    },
    stop() {
      if (!running) return Promise.resolve();
      const done = new Promise(resolve => {
        const previous = stopResolve;
        stopResolve = () => { previous?.(); resolve(); };
      });
      if (!stopping) {
        stopping = true;
        // If frames never arrive (hidden tab) or the loop dies, leaving must still work.
        failsafe = setTimeout(() => { if (stopping) finishStop(); }, 700);
      }
      return done;
    },
  };
}
