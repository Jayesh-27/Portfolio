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
  Texture,
  Vector3,
  VideoTexture,
  WebGLRenderer,
  ZeroFactor,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LENS, lensRects } from './lens-geometry.js';
import { PROJECT_DETAILS, PROJECT_ORDER } from './project-data.js';
import { PROJECT_LISTS } from './project-lists.js';

// The VR menu: a floating glass panel and a Quest 3 Touch Plus controller rendered once per lens
// (true stereo, off-axis cameras that agree on the panel plane). The pointer aims the controller;
// the ray, hover and click all come from where the pointer is inside a lens.

const FONT = '"Helvetica Neue", Helvetica, Arial, sans-serif';
const PANEL_DISTANCE = 2;
const PANEL_Y = 0; // the panel sits exactly in the middle of the lens
const FOV = 38;
const HALF_EYE = 0.034; // half the eye separation, in world units (the panel is 2 units away)
const HAND = new Vector3(0.2, -0.1, -0.95);
const tune = { scale: 3.1 };
const CONTROLLER_TILT = 0.5; // top face leans toward the viewer, like a controller held in a hand
const RAY_ORIGIN = new Vector3(-0.004, 0.031, -0.046); // front of the controller, in hand space (after the tilt)
const RAY_DIRECTION = new Vector3(0, 0, -1); // the ray leaves straight ahead of the hand, a little below the body's axis
const DEFAULT_AIM = { u: -0.18, v: 0.05 };
const TAN_HALF_FOV = Math.tan(MathUtils.degToRad(FOV / 2));

// `wide` and `tall` hold the menu and the Projects list. `detail-*` hold a project's pages (text, image,
// previous/next arrows). Wide panels are about 16:9 so a zoomed panel can fill most of the screen.
const LAYOUTS = {
  wide: { width: 1.16, height: 0.68, columns: 3, rows: 2, header: 0.16 },
  tall: { width: 0.92, height: 1.12, columns: 2, rows: 3, header: 0.15 },
  'detail-wide': { width: 1.5, height: 0.86, columns: 3, rows: 1, header: 0.16 },
  'detail-tall': { width: 0.92, height: 1.34, columns: 3, rows: 1, header: 0.15 },
};
const ARROW_SIZE = 0.092;
const PAGE_BOTTOM = 0.02; // gap between the page area and the panel's bottom edge
const PAGE_FOOTER = 0.116; // height of the page counter row inside the page area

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
  if (content.pages) {
    // A project's title is smaller and more tracked than a menu's or list's.
    const px = (layout.height > 1 ? 0.04 : 0.034) * (w / layout.width);
    ctx.font = `800 ${px}px ${FONT}`;
    spacedText(ctx, content.title, pad, headerHeight * 0.55, px * 0.2);
  } else {
    ctx.font = `800 ${headerHeight * 0.30}px ${FONT}`;
    spacedText(ctx, content.title, pad, headerHeight * 0.55, headerHeight * 0.05);
  }
  if (layout.width > 1 && content.subtitle) {
    ctx.fillStyle = 'rgba(190, 210, 255, 0.62)';
    ctx.font = `600 ${headerHeight * 0.24}px ${FONT}`;
    spacedText(ctx, content.subtitle, w - pad, headerHeight * 0.55, headerHeight * 0.04, 'right');
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.fillRect(pad, headerHeight * 0.98, w - pad * 2, 2);
}

const ICONS = {
  chess(ctx) {
    // A pawn: head, tapered body and base.
    ctx.beginPath();
    ctx.arc(0, -0.56, 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-0.2, -0.26);
    ctx.lineTo(-0.38, 0.5);
    ctx.moveTo(0.2, -0.26);
    ctx.lineTo(0.38, 0.5);
    ctx.stroke();
    roundedRect(ctx, -0.64, 0.5, 1.28, 0.42, 0.14);
    ctx.stroke();
  },
  glove(ctx) {
    // A boxing glove from the side: rounded fist with the thumb, then the cuff.
    ctx.beginPath();
    ctx.moveTo(-0.5, 0.2);
    ctx.lineTo(-0.5, -0.32);
    ctx.bezierCurveTo(-0.5, -0.88, 0.62, -0.92, 0.66, -0.3);
    ctx.bezierCurveTo(0.7, 0.12, 0.5, 0.26, 0.38, 0.28);
    ctx.lineTo(-0.5, 0.2);
    ctx.moveTo(-0.12, 0.08);
    ctx.bezierCurveTo(-0.14, -0.2, 0.2, -0.26, 0.3, -0.06);
    ctx.stroke();
    roundedRect(ctx, -0.46, 0.3, 0.84, 0.5, 0.1);
    ctx.stroke();
  },
  portal(ctx) {
    // An oval portal with a smaller ring inside and a spark at its edge.
    ctx.beginPath();
    ctx.ellipse(0, 0, 0.62, 0.88, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0.06, 0.32, 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0.78, -0.62);
    ctx.lineTo(0.78, -0.3);
    ctx.moveTo(0.62, -0.46);
    ctx.lineTo(0.94, -0.46);
    ctx.stroke();
  },
  ship(ctx) {
    // A sailing ship: hull, mast and a sail.
    ctx.beginPath();
    ctx.moveTo(-0.9, 0.36);
    ctx.lineTo(0.9, 0.36);
    ctx.lineTo(0.58, 0.78);
    ctx.lineTo(-0.58, 0.78);
    ctx.closePath();
    ctx.moveTo(0, 0.36);
    ctx.lineTo(0, -0.92);
    ctx.moveTo(0.08, -0.74);
    ctx.quadraticCurveTo(0.66, -0.3, 0.08, 0.2);
    ctx.moveTo(0, -0.92);
    ctx.lineTo(-0.34, -0.8);
    ctx.lineTo(0, -0.68);
    ctx.stroke();
  },
  party(ctx) {
    // A party popper: a cone tipped over, with confetti bursting from its mouth.
    ctx.beginPath();
    ctx.moveTo(-0.86, 0.86);
    ctx.lineTo(-0.5, -0.14);
    ctx.lineTo(0.14, 0.5);
    ctx.closePath();
    ctx.moveTo(-0.67, 0.38);
    ctx.lineTo(-0.38, 0.67);
    ctx.moveTo(-0.02, -0.34);
    ctx.lineTo(0.12, -0.88);
    ctx.moveTo(0.3, -0.06);
    ctx.lineTo(0.78, -0.4);
    ctx.moveTo(0.34, 0.34);
    ctx.lineTo(0.88, 0.3);
    ctx.stroke();
    for (const [x, y] of [[0.44, -0.62], [0.76, 0.0], [-0.26, -0.62], [0.62, 0.66]]) {
      ctx.beginPath();
      ctx.arc(x, y, 0.07, 0, Math.PI * 2);
      ctx.stroke();
    }
  },
  projects(ctx) {
    for (const [x, y] of [[-0.8, -0.8], [0.08, -0.8], [-0.8, 0.08], [0.08, 0.08]]) {
      roundedRect(ctx, x, y, 0.72, 0.72, 0.16);
      ctx.stroke();
    }
  },
  helmet(ctx) {
    // A combat helmet from the side: dome, brim and a chin strap.
    ctx.beginPath();
    ctx.moveTo(-0.86, 0.22);
    ctx.bezierCurveTo(-0.86, -0.82, 0.86, -0.82, 0.86, 0.22);
    ctx.lineTo(-0.86, 0.22);
    ctx.moveTo(-0.96, 0.22);
    ctx.lineTo(0.96, 0.22);
    ctx.moveTo(-0.52, 0.22);
    ctx.quadraticCurveTo(-0.3, 0.78, 0.12, 0.74);
    ctx.moveTo(-0.42, -0.2);
    ctx.lineTo(0.42, -0.2);
    ctx.stroke();
  },
  knight(ctx) {
    // A chess knight: horse head, mane edge and base.
    ctx.beginPath();
    ctx.moveTo(-0.46, 0.5);
    ctx.lineTo(-0.36, -0.1);
    ctx.bezierCurveTo(-0.44, -0.6, -0.04, -0.94, 0.3, -0.78);
    ctx.lineTo(0.66, -0.2);
    ctx.lineTo(0.5, -0.02);
    ctx.lineTo(0.12, -0.18);
    ctx.lineTo(0.46, 0.5);
    ctx.stroke();
    roundedRect(ctx, -0.64, 0.5, 1.28, 0.38, 0.12);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0.18, -0.5, 0.06, 0, Math.PI * 2);
    ctx.stroke();
  },
  slingshot(ctx) {
    // A Y-shaped slingshot with the band pulled back around a stone.
    ctx.beginPath();
    ctx.moveTo(0, 0.92);
    ctx.lineTo(0, 0.12);
    ctx.quadraticCurveTo(-0.5, 0.02, -0.56, -0.8);
    ctx.moveTo(0, 0.12);
    ctx.quadraticCurveTo(0.5, 0.02, 0.56, -0.8);
    ctx.moveTo(-0.56, -0.74);
    ctx.lineTo(-0.1, -0.22);
    ctx.moveTo(0.56, -0.74);
    ctx.lineTo(0.1, -0.22);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -0.2, 0.12, 0, Math.PI * 2);
    ctx.stroke();
  },
  crosshair(ctx) {
    ctx.beginPath();
    ctx.arc(0, 0, 0.62, 0, Math.PI * 2);
    ctx.moveTo(0, -0.95);
    ctx.lineTo(0, -0.3);
    ctx.moveTo(0, 0.3);
    ctx.lineTo(0, 0.95);
    ctx.moveTo(-0.95, 0);
    ctx.lineTo(-0.3, 0);
    ctx.moveTo(0.3, 0);
    ctx.lineTo(0.95, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 0.05, 0, Math.PI * 2);
    ctx.stroke();
  },
  cookie(ctx) {
    // A round cookie with a bite out of it and chocolate chips.
    ctx.beginPath();
    ctx.arc(0, 0, 0.86, Math.PI * 0.08, Math.PI * 1.86);
    ctx.arc(0.74, -0.34, 0.26, Math.PI * 1.2, Math.PI * 0.55, true);
    ctx.stroke();
    for (const [x, y] of [[-0.36, -0.36], [0.14, -0.06], [-0.3, 0.34], [0.34, 0.42]]) {
      ctx.beginPath();
      ctx.arc(x, y, 0.08, 0, Math.PI * 2);
      ctx.stroke();
    }
  },
  sun(ctx) {
    ctx.beginPath();
    ctx.arc(0, 0, 0.38, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      ctx.moveTo(Math.cos(angle) * 0.6, Math.sin(angle) * 0.6);
      ctx.lineTo(Math.cos(angle) * 0.9, Math.sin(angle) * 0.9);
    }
    ctx.stroke();
  },
  paw(ctx) {
    // A paw print: a rounded pad and four toes.
    ctx.beginPath();
    ctx.moveTo(0, 0.04);
    ctx.bezierCurveTo(0.42, 0.04, 0.62, 0.52, 0.42, 0.74);
    ctx.bezierCurveTo(0.24, 0.92, -0.24, 0.92, -0.42, 0.74);
    ctx.bezierCurveTo(-0.62, 0.52, -0.42, 0.04, 0, 0.04);
    ctx.stroke();
    for (const [x, y, r] of [[-0.66, -0.2, 0.17], [-0.26, -0.58, 0.18], [0.26, -0.58, 0.18], [0.66, -0.2, 0.17]]) {
      ctx.beginPath();
      ctx.ellipse(x, y, r * 0.85, r, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  },
  racket(ctx) {
    // A table tennis bat and a ball.
    ctx.beginPath();
    ctx.ellipse(-0.12, -0.2, 0.5, 0.56, -0.5, 0, Math.PI * 2);
    ctx.moveTo(0.16, 0.26);
    ctx.lineTo(0.5, 0.82);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0.66, -0.56, 0.14, 0, Math.PI * 2);
    ctx.stroke();
  },
  pose(ctx) {
    // A stick figure with both arms up, tracked joints as dots.
    ctx.beginPath();
    ctx.arc(0, -0.7, 0.18, 0, Math.PI * 2);
    ctx.moveTo(0, -0.5);
    ctx.lineTo(0, 0.2);
    ctx.lineTo(-0.38, 0.9);
    ctx.moveTo(0, 0.2);
    ctx.lineTo(0.38, 0.9);
    ctx.moveTo(-0.72, -0.82);
    ctx.lineTo(-0.36, -0.3);
    ctx.lineTo(0.36, -0.3);
    ctx.lineTo(0.72, -0.82);
    ctx.stroke();
    for (const [x, y] of [[-0.36, -0.3], [0.36, -0.3], [0, 0.2]]) {
      ctx.beginPath();
      ctx.arc(x, y, 0.07, 0, Math.PI * 2);
      ctx.stroke();
    }
  },
  wall(ctx) {
    // A wall with a body-shaped hole: head, arms out, legs apart.
    roundedRect(ctx, -0.86, -0.86, 1.72, 1.72, 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -0.5, 0.16, 0, Math.PI * 2);
    ctx.moveTo(-0.62, -0.18);
    ctx.lineTo(0.62, -0.18);
    ctx.moveTo(0, -0.3);
    ctx.lineTo(0, 0.24);
    ctx.lineTo(-0.34, 0.7);
    ctx.moveTo(0, 0.24);
    ctx.lineTo(0.34, 0.7);
    ctx.stroke();
  },
  servo(ctx) {
    // A servo motor: the body, its mounting tabs and the arm on top.
    ctx.beginPath();
    ctx.rect(-0.5, -0.3, 1, 0.9);
    ctx.moveTo(-0.8, -0.1);
    ctx.lineTo(0.8, -0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-0.15, -0.5, 0.14, 0, Math.PI * 2);
    ctx.moveTo(-0.15, -0.5);
    ctx.lineTo(0.62, -0.86);
    ctx.stroke();
  },
  shield(ctx) {
    // A shield with a star: Defend, Hold, Attack.
    ctx.beginPath();
    ctx.moveTo(0, -0.9);
    ctx.lineTo(0.72, -0.62);
    ctx.bezierCurveTo(0.72, 0.1, 0.5, 0.6, 0, 0.92);
    ctx.bezierCurveTo(-0.5, 0.6, -0.72, 0.1, -0.72, -0.62);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const radius = i % 2 ? 0.16 : 0.36;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius - 0.04;
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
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

// A project page's arrows: next is filled, previous is an outline; a dim arrow stays visible.
function drawPagerArrow(ctx, w, h, { id, disabled }, hovered) {
  const size = Math.min(w, h);
  const filled = id === 'next' && !disabled;
  const lit = hovered && !disabled;
  ctx.save();
  if (lit) {
    ctx.shadowColor = 'rgba(120, 175, 255, 0.85)';
    ctx.shadowBlur = size * 0.12;
  }
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, size / 2 - (lit ? 4 : 3), 0, Math.PI * 2);
  ctx.fillStyle = filled ? (lit ? '#a3bcff' : PAGE.next) : lit ? 'rgba(104, 150, 255, 0.34)' : 'rgba(255, 255, 255, 0.03)';
  ctx.fill();
  ctx.shadowBlur = 0;
  if (!filled) {
    ctx.lineWidth = lit ? 4 : 2.5;
    ctx.strokeStyle = lit ? 'rgba(176, 208, 255, 0.98)' : 'rgba(255, 255, 255, 0.18)';
    ctx.stroke();
  }
  const direction = id === 'next' ? 1 : -1;
  ctx.beginPath();
  ctx.moveTo(w / 2 - direction * size * 0.06, h / 2 - size * 0.14);
  ctx.lineTo(w / 2 + direction * size * 0.08, h / 2);
  ctx.lineTo(w / 2 - direction * size * 0.06, h / 2 + size * 0.14);
  ctx.lineWidth = size * 0.065;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = filled ? PAGE.ink : disabled ? 'rgba(255, 255, 255, 0.3)' : 'rgba(240, 245, 255, 0.92)';
  ctx.stroke();
  ctx.restore();
}

function drawArrowButton(ctx, w, h, { id, disabled }, hovered) {
  const size = Math.min(w, h);
  const inset = hovered ? 4 : 3;
  ctx.save();
  ctx.globalAlpha = disabled ? 0.32 : 1;
  if (hovered) {
    ctx.shadowColor = 'rgba(120, 175, 255, 0.85)';
    ctx.shadowBlur = size * 0.12;
  }
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, size / 2 - inset, 0, Math.PI * 2);
  ctx.fillStyle = hovered ? 'rgba(104, 150, 255, 0.34)' : 'rgba(255, 255, 255, 0.075)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = hovered ? 4 : 2.5;
  ctx.strokeStyle = hovered ? 'rgba(176, 208, 255, 0.98)' : 'rgba(255, 255, 255, 0.2)';
  ctx.stroke();
  const direction = id === 'next' ? 1 : -1;
  ctx.beginPath();
  ctx.moveTo(w / 2 - direction * size * 0.07, h / 2 - size * 0.17);
  ctx.lineTo(w / 2 + direction * size * 0.1, h / 2);
  ctx.lineTo(w / 2 - direction * size * 0.07, h / 2 + size * 0.17);
  ctx.lineWidth = size * 0.07;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = hovered ? '#ffffff' : 'rgba(240, 245, 255, 0.92)';
  ctx.stroke();
  ctx.restore();
}

function drawButton(ctx, w, h, item, hovered) {
  const { id, icon, label, kind } = item;
  if (kind === 'arrow') {
    if (item.page) drawPagerArrow(ctx, w, h, item, hovered);
    else drawArrowButton(ctx, w, h, item, hovered);
    return;
  }
  if (kind === 'link') {
    // The button itself is painted on the page; this only lights it up, exactly over its outline
    // (same corners, no lift or scale, so the two never show as offset boxes).
    if (!hovered) return;
    const radius = w * (item.radius ?? 0.04);
    roundedRect(ctx, 1.5, 1.5, w - 3, h - 3, radius);
    ctx.fillStyle = 'rgba(120, 160, 255, 0.2)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(176, 208, 255, 0.95)';
    ctx.stroke();
    return;
  }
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
    let px = h * 0.4;
    ctx.font = `700 ${px}px ${FONT}`;
    while (px > 8 && ctx.measureText(label).width > w * 0.82) {
      px -= 1;
      ctx.font = `700 ${px}px ${FONT}`;
    }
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

// ---- Project pages (text + image per page) ---------------------------------------------------------

const imageCache = new Map();
const videoCache = new Map();
function loadVideo(src) {
  let video = videoCache.get(src);
  if (!video) {
    video = document.createElement('video');
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = 'auto';
    video.crossOrigin = 'anonymous';
    video.src = src;
    videoCache.set(src, video);
  }
  return video;
}

function loadImage(src) {
  let entry = imageCache.get(src);
  if (!entry) {
    const img = new Image();
    entry = { img, ready: false, promise: null };
    entry.promise = new Promise(resolve => {
      img.onload = () => { entry.ready = true; resolve(entry); };
      img.onerror = () => {
        imageCache.delete(src); // a failed load may be retried the next time the page is shown
        resolve(entry);
      };
    });
    img.src = src;
    imageCache.set(src, entry);
  }
  return entry;
}

const PAGE_TONES = { win: '#5be8ff', draw: '#98a4bd', loss: '#ff6b86' };
const font = (weight, px) => `${weight} ${px}px ${FONT}`;

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// Wraps a bullet that may start with a bold term ({ term, text }) into lines of styled words.
function wrapRich(ctx, bullet, maxWidth, px, fontOf = font) {
  const words = [];
  if (typeof bullet === 'string') {
    for (const word of bullet.split(/\s+/).filter(Boolean)) words.push({ word, weight: 500 });
  } else {
    for (const word of bullet.term.split(/\s+/).filter(Boolean)) words.push({ word, weight: 750 });
    for (const word of bullet.text.split(/\s+/).filter(Boolean)) words.push({ word, weight: 500 });
  }
  const lines = [];
  let line = [];
  let width = 0;
  for (const item of words) {
    ctx.font = fontOf(item.weight, px);
    const wordWidth = ctx.measureText(item.word).width;
    const spaceWidth = line.length ? ctx.measureText(' ').width : 0;
    if (line.length && width + spaceWidth + wordWidth > maxWidth) {
      lines.push(line);
      line = [];
      width = 0;
    }
    item.x = width + (line.length ? spaceWidth : 0);
    width = item.x + wordWidth;
    line.push(item);
  }
  if (line.length) lines.push(line);
  return lines;
}

const bulletText = bullet => (typeof bullet === 'string' ? bullet : `${bullet.term} ${bullet.text}`);

// A page's text blocks: a page may use `sections` ({ heading, text, bullets }), plain `bullets`, or both.
function pageSections(page) {
  const sections = [...(page.sections ?? [])];
  if (page.bullets) sections.unshift({ bullets: page.bullets });
  return sections;
}

// A project page is one texture over the whole panel (under the panel's own title, Back pill and header
// line). Everything here is in panel units from the panel's top left corner, times `unit` (page-canvas
// pixels per panel unit). Wide panels: a text column on the left, the picture framed on the right, the
// pager bottom left. Phone panels: the picture under the header, the text under it, the pager at the
// bottom centre.
const PAGE = {
  accent: '#8fb4ff', // section labels, bullet dots, link labels
  next: '#7f9ff2', // the filled next arrow
  ink: '#0f1a33', // the arrow on it
  muted: 'rgba(205, 214, 232, 0.82)', // the lead
  text: 'rgba(236, 242, 255, 0.9)',
};
const PAGER_ARROW = 0.06; // the page arrows at the bottom left of a wide page
const PAGER_Y = 0.78; // their centre, from the panel's top
const TALL_MEDIA = 0.4; // the picture's slot under the header on a phone
const MEDIA_RADIUS = 0.022;

// Where a page's picture goes, in panel units. It fills its slot (cropped a little, like CSS object-fit:
// cover) when its shape is close to the slot's; otherwise (square boards, portrait shots, very wide
// diagrams) it sits whole in the middle of the slot.
function pageMedia(layout, img) {
  const aspect = img.naturalWidth / img.naturalHeight;
  const slot = layout.height > 1
    ? { x: 0.06, y: layout.header + 0.03, w: layout.width - 0.12, h: TALL_MEDIA }
    : { x: 0.7, y: 0.198, w: 0.74, h: 0.612 };
  const slotAspect = slot.w / slot.h;
  if (aspect >= slotAspect * 0.9 && aspect <= slotAspect * 1.32) return { ...slot, aspect };
  const w = Math.min(slot.w, slot.h * aspect);
  const h = w / aspect;
  return { x: slot.x + (slot.w - w) / 2, y: slot.y + (slot.h - h) / 2, w, h, aspect };
}

// The picture's alpha (white = opaque): rounded corners, for the still and the clip alike.
function mediaMask(media) {
  const width = 512;
  return makeTexture(width, Math.max(8, Math.round((width * media.h) / media.w)), (ctx, w, h) => {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
    roundedRect(ctx, 0, 0, w, h, (MEDIA_RADIUS * w) / media.w);
    ctx.fillStyle = '#fff';
    ctx.fill();
  }, true);
}

// Crops a texture to cover a box of the given aspect, keeping its centre (like CSS object-fit: cover).
function coverCrop(texture, aspect, boxAspect) {
  const fx = aspect > boxAspect ? boxAspect / aspect : 1;
  const fy = aspect < boxAspect ? aspect / boxAspect : 1;
  texture.repeat.set(fx, fy);
  texture.offset.set((1 - fx) / 2, (1 - fy) / 2);
}

// Lays out (and, when `draw` is true, paints) a page's text: the tag pills, heading, lead, stat row,
// sections and link buttons. Returns the height used, so the caller can find the type size that fits.
function flowPage(ctx, page, tags, rect, unit, scale, draw) {
  const x = rect.x;
  const w = rect.w;
  let y = rect.y;
  const s = unit * scale;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  // Tag pills, wrapping onto a second row if they must.
  if (tags?.length) {
    const px = 0.016 * s;
    const pillHeight = 0.034 * s;
    const padX = 0.015 * s;
    const gap = 0.008 * s;
    ctx.font = font(600, px);
    let cursor = x;
    for (const tag of tags) {
      const pillWidth = ctx.measureText(tag).width + padX * 2;
      if (cursor > x && cursor + pillWidth > x + w) {
        cursor = x;
        y += pillHeight + gap;
      }
      if (draw) {
        roundedRect(ctx, cursor, y, pillWidth, pillHeight, pillHeight / 2);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
        ctx.fill();
        ctx.lineWidth = Math.max(1.5, 0.0015 * s);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
        ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.86)';
        ctx.textBaseline = 'middle';
        ctx.fillText(tag, cursor + padX, y + pillHeight / 2 + px * 0.04);
        ctx.textBaseline = 'top';
      }
      cursor += pillWidth + gap;
    }
    y += pillHeight + 0.018 * s;
  }

  const headingPx = 0.042 * s;
  ctx.font = font(800, headingPx);
  for (const line of wrapText(ctx, page.heading, w)) {
    if (draw) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.97)';
      ctx.fillText(line, x, y);
    }
    y += headingPx * 1.12;
  }
  y += 0.018 * s;

  if (page.lead) {
    const px = 0.022 * s;
    ctx.font = font(500, px);
    for (const line of wrapText(ctx, page.lead, w)) {
      if (draw) {
        ctx.fillStyle = PAGE.muted;
        ctx.fillText(line, x, y);
      }
      y += px * 1.4;
    }
    y += 0.026 * s;
  }

  if (page.stats) {
    const valuePx = 0.056 * s;
    const labelPx = 0.0135 * s;
    let cursor = x;
    for (const stat of page.stats) {
      ctx.font = font(800, valuePx);
      const valueWidth = ctx.measureText(stat.value).width;
      if (draw) {
        ctx.fillStyle = PAGE_TONES[stat.tone] ?? '#ffffff';
        ctx.fillText(stat.value, cursor, y);
      }
      ctx.font = font(700, labelPx);
      const labelWidth = ctx.measureText(stat.label).width + stat.label.length * labelPx * 0.12;
      if (draw) {
        ctx.fillStyle = 'rgba(190, 210, 255, 0.62)';
        spacedText(ctx, stat.label, cursor, y + valuePx * 1.08, labelPx * 0.12);
      }
      cursor += Math.max(valueWidth, labelWidth) + 0.04 * s;
    }
    y += valuePx * 1.08 + labelPx * 1.3 + 0.026 * s;
  }

  const px = 0.02 * s;
  const lineHeight = px * 1.45;
  const indent = 0.021 * s;
  for (const section of pageSections(page)) {
    if (section.heading) {
      const headPx = 0.0145 * s;
      ctx.font = font(700, headPx);
      if (draw) {
        ctx.fillStyle = PAGE.accent;
        spacedText(ctx, section.heading.toUpperCase(), x, y, headPx * 0.16);
      }
      y += headPx * 1.3 + 0.012 * s;
    }
    if (section.text) {
      ctx.font = font(500, px);
      for (const line of wrapText(ctx, section.text, w)) {
        if (draw) {
          ctx.fillStyle = PAGE.text;
          ctx.fillText(line, x, y + (lineHeight - px) / 2);
        }
        y += lineHeight;
      }
      y += 0.011 * s;
    }
    for (const bullet of section.bullets ?? []) {
      const lines = wrapRich(ctx, bullet, w - indent, px);
      if (draw) {
        ctx.fillStyle = PAGE.accent;
        ctx.beginPath();
        ctx.arc(x + 0.0035 * s, y + lineHeight / 2, 0.0035 * s, 0, Math.PI * 2);
        ctx.fill();
        lines.forEach((line, i) => {
          for (const item of line) {
            ctx.font = font(item.weight, px);
            ctx.fillStyle = item.weight > 600 ? '#ffffff' : PAGE.text;
            ctx.fillText(item.word, x + indent + item.x, y + i * lineHeight + (lineHeight - px) / 2);
          }
        });
      }
      y += lines.length * lineHeight + 0.011 * s;
    }
    y += 0.02 * s;
  }

  // Links are buttons: a small label over the address, an arrow on the right. The button is painted
  // here; a transparent button laid over its box (see buildPanel) makes it clickable and lights it up.
  if (page.links) {
    const labelPx = 0.012 * s;
    const arrowPx = 0.02 * s;
    const padX = 0.023 * s;
    const padY = 0.014 * s;
    const gapX = 0.018 * s;
    for (const link of page.links) {
      ctx.font = font(800, arrowPx);
      const arrowWidth = ctx.measureText('↗').width;
      const label = link.label.toUpperCase();
      ctx.font = font(700, labelPx);
      const labelWidth = ctx.measureText(label).width + label.length * labelPx * 0.12;
      let addressPx = 0.02 * s;
      ctx.font = font(700, addressPx);
      let addressWidth = ctx.measureText(link.text).width;
      const maxInner = w - padX * 2 - gapX - arrowWidth;
      if (addressWidth > maxInner) {
        addressPx *= maxInner / addressWidth;
        ctx.font = font(700, addressPx);
        addressWidth = ctx.measureText(link.text).width;
      }
      const inner = Math.min(maxInner, Math.max(labelWidth, addressWidth));
      const boxWidth = padX * 2 + inner + gapX + arrowWidth;
      const boxHeight = padY * 2 + labelPx * 1.25 + 0.005 * s + addressPx * 1.2;
      if (draw) {
        roundedRect(ctx, x, y, boxWidth, boxHeight, 0.014 * s);
        ctx.fillStyle = 'rgba(120, 160, 255, 0.12)';
        ctx.fill();
        ctx.lineWidth = Math.max(1.5, 0.0015 * s);
        ctx.strokeStyle = 'rgba(143, 180, 255, 0.55)';
        ctx.stroke();
        ctx.font = font(700, labelPx);
        ctx.fillStyle = PAGE.accent;
        spacedText(ctx, label, x + padX, y + padY, labelPx * 0.12);
        ctx.font = font(700, addressPx);
        ctx.fillStyle = '#ffffff';
        ctx.fillText(link.text, x + padX, y + padY + labelPx * 1.25 + 0.005 * s);
        ctx.font = font(800, arrowPx);
        ctx.fillStyle = PAGE.accent;
        ctx.textBaseline = 'middle';
        ctx.fillText('↗', x + boxWidth - padX - arrowWidth, y + boxHeight / 2);
        ctx.textBaseline = 'top';
        pageBoxes.links.push({ x, y, w: boxWidth, h: boxHeight, r: 0.014 * s });
      }
      y += boxHeight + 0.01 * s;
    }
  }
  return y - rect.y;
}

// One type size for every project page: the largest scale at which all pages of all projects fit their
// text column. Cached per column size, so a page never gets a different size from its neighbours.
const fitScales = new Map();
function sharedScale(ctx, rect, unit, start) {
  const key = `${Math.round(rect.w)}x${Math.round(rect.h)}:${Math.round(unit)}:${start}`;
  if (fitScales.has(key)) return fitScales.get(key);
  let scale = start;
  for (const project of Object.values(PROJECT_DETAILS)) {
    for (const page of project.pages) {
      while (scale > 0.55 && flowPage(ctx, page, project.tags, rect, unit, scale, false) > rect.h) scale -= 0.02;
    }
  }
  fitScales.set(key, scale);
  return scale;
}

// Where the last painted page put its links and its picture, in page-canvas pixels (links) and panel
// units (media). buildPanel turns these into the link buttons and the picture and clip planes.
const pageBoxes = { links: [], media: null };

// The caption, as a dark chip on the picture's top left corner (the controller sits bottom right).
function drawCaption(ctx, page, media, layout, unit) {
  const px = (layout.height > 1 ? 0.02 : 0.016) * unit;
  const padX = px * 0.9;
  const padY = px * 0.62;
  ctx.font = font(800, px * 0.75);
  const icon = page.video ? '▶' : '';
  const iconWidth = icon ? ctx.measureText(icon).width + px * 0.6 : 0;
  const maxWidth = (media.w - 0.032) * unit;
  ctx.font = font(700, px);
  // At most two lines; when it wraps, narrow the chip until the two lines are about even (no lone word).
  let wrapWidth = maxWidth - padX * 2 - iconWidth;
  let lines = wrapText(ctx, page.caption, wrapWidth);
  if (lines.length === 2) {
    while (wrapText(ctx, page.caption, wrapWidth - px).length === 2) wrapWidth -= px;
    lines = wrapText(ctx, page.caption, wrapWidth);
  }
  lines = lines.slice(0, 2);
  const textWidth = Math.max(...lines.map(line => ctx.measureText(line).width));
  const chipWidth = padX * 2 + iconWidth + textWidth;
  const chipHeight = padY * 2 + lines.length * px * 1.25;
  const x = (media.x + 0.016) * unit;
  const y = (media.y + 0.016) * unit;
  roundedRect(ctx, x, y, chipWidth, chipHeight, px * 0.5);
  ctx.fillStyle = 'rgba(10, 14, 24, 0.74)';
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  if (icon) {
    ctx.font = font(800, px * 0.75);
    ctx.fillStyle = PAGE.accent;
    ctx.fillText(icon, x + padX, y + padY + px * 0.22);
  }
  ctx.font = font(700, px);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  lines.forEach((line, i) => ctx.fillText(line, x + padX + iconWidth, y + padY + i * px * 1.25 + px * 0.1));
}

// One page of a project: text column, caption and the pager's words. The picture and clip are planes
// under this texture (see attachMedia); this paints nothing where the picture goes.
function drawProjectPage(ctx, w, h, layout, content, index, unit) {
  pageBoxes.links = [];
  pageBoxes.media = null;
  const page = content.pages[index];
  const count = content.pages.length;
  const tall = layout.height > 1;
  const entry = page.image ? loadImage(page.image) : null;
  const media = entry?.ready ? pageMedia(layout, entry.img) : null;
  pageBoxes.media = media;
  const footerTop = layout.height - PAGE_BOTTOM - PAGE_FOOTER;
  let rect;
  if (tall) {
    const top = layout.header + (page.image ? 0.03 + TALL_MEDIA : 0) + 0.035;
    rect = { x: 0.06, y: top, w: layout.width - 0.12, h: footerTop - 0.02 - top };
  } else {
    rect = { x: 0.06, y: 0.198, w: page.image ? 0.6 : layout.width - 0.12, h: PAGER_Y - PAGER_ARROW / 2 - 0.03 - 0.198 };
  }
  const textRect = { x: rect.x * unit, y: rect.y * unit, w: rect.w * unit, h: rect.h * unit };
  // Every project page uses the same type size; the clip is a last resort for very small screens. On a
  // phone the column is narrow, so the type starts larger there.
  const scale = sharedScale(ctx, textRect, unit, tall ? 1.6 : 1);
  ctx.save();
  ctx.beginPath();
  ctx.rect(textRect.x - 4, textRect.y - 4, textRect.w + 8, textRect.h + 8);
  ctx.clip();
  flowPage(ctx, page, content.tags, textRect, unit, scale, true);
  ctx.restore();

  if (entry && !entry.ready) {
    ctx.fillStyle = 'rgba(190, 210, 255, 0.5)';
    ctx.font = font(600, 0.02 * unit);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const cx = tall ? layout.width / 2 : 1.07;
    const cy = tall ? layout.header + 0.03 + TALL_MEDIA / 2 : 0.504;
    ctx.fillText('Loading image', cx * unit, cy * unit);
  }
  if (page.caption && media) drawCaption(ctx, page, media, layout, unit);

  // The pager's words: "1 / 3" (and on wide panels "Next: <heading>" under it), beside the arrows.
  const counter = `${index + 1} / ${count}`;
  if (tall) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(225, 235, 255, 0.82)';
    ctx.font = font(700, 0.028 * unit);
    spacedText(ctx, counter, (layout.width / 2) * unit, (footerTop + PAGE_FOOTER / 2) * unit, 0.002 * unit, 'center');
    return;
  }
  const left = (0.06 + PAGER_ARROW * 2 + 0.012 + 0.02) * unit;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.font = font(700, 0.0145 * unit);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  spacedText(ctx, counter, left, (PAGER_Y - 0.026) * unit, 0.003 * unit);
  const label = index < count - 1 ? `Next: ${content.pages[index + 1].heading}` : 'Last page';
  const maxWidth = 0.66 * unit - left;
  let px = 0.019 * unit;
  ctx.font = font(700, px);
  while (px > 8 && ctx.measureText(label).width > maxWidth) {
    px -= 1;
    ctx.font = font(700, px);
  }
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.fillText(label, left, (PAGER_Y + 0.002) * unit);
}

// A paged list's footer, drawn on the panel itself: "2 / 3" and a dot per page, between the arrows
// (the same look and place as a project's page counter).
function drawListFooter(ctx, w, h, layout, index, count) {
  const unit = w / layout.width;
  const footerHeight = PAGE_FOOTER * unit;
  const footerTop = h - (PAGE_BOTTOM * unit) - footerHeight;
  const centerX = w / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(225, 235, 255, 0.82)';
  ctx.font = font(700, 0.028 * unit);
  spacedText(ctx, `${index + 1} / ${count}`, centerX, footerTop + footerHeight * 0.34, 0.002 * unit, 'center');
  const pitch = 0.032 * unit;
  const dotY = footerTop + footerHeight * 0.74;
  for (let i = 0; i < count; i++) {
    const x = centerX + (i - (count - 1) / 2) * pitch;
    const active = i === index;
    const dotWidth = active ? 0.026 * unit : 0.0125 * unit;
    roundedRect(ctx, x - dotWidth / 2, dotY - 0.0062 * unit, dotWidth, 0.0124 * unit, 0.0062 * unit);
    ctx.fillStyle = active ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.3)';
    ctx.fill();
  }
}

function makePageTexture(boxWidth, boxHeight, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = Math.round((2048 * boxHeight) / boxWidth);
  const context = canvas.getContext('2d');
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const paint = () => {
    context.clearRect(0, 0, canvas.width, canvas.height);
    draw(context, canvas.width, canvas.height, canvas.width / boxWidth);
    texture.needsUpdate = true;
  };
  paint();
  return { texture, paint };
}

// What the panel shows. The first panel is the main menu; clicking Projects swaps in the list
// (project-lists.js), and clicking a project (project-data.js) swaps in its pages.
// The list shows six cards a page (the grid is 3 x 2 wide, 2 x 3 tall) and pages through the rest.
const CARDS_PER_PAGE = 6;
// A project's list: its `list` id if it has one, otherwise the Projects list.
const listOf = detail => detail.list ?? 'projects';
function listProjectIds(listId) {
  const ids = Object.keys(PROJECT_DETAILS).filter(id => listOf(PROJECT_DETAILS[id]) === listId);
  // PROJECT_ORDER first, in its order; anything it leaves out follows.
  const rank = id => {
    const index = PROJECT_ORDER.indexOf(id);
    return index < 0 ? PROJECT_ORDER.length : index;
  };
  return ids.sort((a, b) => rank(a) - rank(b));
}
function listCards(listId) {
  return listProjectIds(listId).map(id => ({ id, label: PROJECT_DETAILS[id].card.label, icon: PROJECT_DETAILS[id].card.icon }));
}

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
    menu: { title: 'JAYESH FATNANI', subtitle: 'XR DEVELOPER', items: menuDefs },
  };
  for (const [id, list] of Object.entries(PROJECT_LISTS)) {
    CONTENT[id] = { title: list.title, subtitle: '', back: true, list: true, items: listCards(id) };
  }
  for (const [id, detail] of Object.entries(PROJECT_DETAILS)) {
    CONTENT[id] = {
      title: detail.title,
      subtitle: '',
      back: true,
      pages: detail.pages,
      items: [],
      parent: listOf(detail),
      tags: detail.tags,
    };
  }
  let items = [];
  let contentId = 'menu';
  let builtContent = '';
  let pageIndex = 0; // which page of a project is showing
  let listPage = 0; // which page of the list shows; kept while a project is open, so Back returns to it
  let pageDirection = 1; // which way the last page turn went, for the slide-in
  let pageFade = 1; // 0 -> 1 after a page turn, so the new page eases in
  let itemFade = 1; // the same for the buttons after the panel swaps between a list and a project
  let pageMesh = null;
  let videoMesh = null; // the page's clip, laid over its picture (the picture stays as the poster)
  let mediaMesh = null; // the page's still picture, a plane under the page texture
  let playing = null; // the <video> now playing
  let pageFrame = null; // maps page-canvas pixels to panel units: { unit, left, top }
  let pagePaint = null;
  const isProject = id => Boolean(CONTENT[id]?.pages);
  const isList = id => Boolean(CONTENT[id]?.list);
  const listPageCount = id => Math.max(1, Math.ceil(CONTENT[id].items.length / CARDS_PER_PAGE));
  // Prev / next and a page counter: a project's pages, or a list with more than one page of cards.
  const pageCount = () => {
    const content = CONTENT[contentId];
    if (content.pages) return content.pages.length;
    return isList(contentId) ? listPageCount(contentId) : 1;
  };
  const isPaged = () => pageCount() > 1 || isProject(contentId);
  const pageStatus = document.createElement('p');
  pageStatus.setAttribute('role', 'status');
  pageStatus.setAttribute('aria-live', 'polite');

  // Swap what the panel offers, keeping the real (visually hidden) buttons in step for keyboards.
  function applyContent(id, { fade = false } = {}) {
    // Coming from the menu, a list starts on its first page; coming back from a project, it stays put.
    if (isList(id) && !isProject(contentId)) listPage = 0;
    if (isList(id)) listPage = Math.min(listPage, listPageCount(id) - 1);
    contentId = id;
    builtContent = ''; // the panel meshes belong to the old items; rebuild on the next layout
    pageIndex = isList(id) ? listPage : 0;
    pageDirection = 1;
    pageFade = fade ? 0 : 1;
    itemFade = fade ? 0 : 1;
    makeItems();
    preloadListPage();
  }

  // Fetch the images of the projects on the list page in view, so their pages open with them ready.
  function preloadListPage() {
    const listId = isList(contentId) ? contentId : CONTENT[contentId].parent;
    if (!listId) return;
    const start = listPage * CARDS_PER_PAGE;
    for (const card of CONTENT[listId].items.slice(start, start + CARDS_PER_PAGE)) {
      for (const page of PROJECT_DETAILS[card.id].pages) if (page.image) loadImage(page.image);
    }
  }

  // The buttons for the current content (and page): the 3D panel draws them, the hidden buttons mirror them.
  function makeItems() {
    const content = CONTENT[contentId];
    let defs;
    if (content.pages) {
      const links = (content.pages[pageIndex].links ?? []).map((link, i) => ({
        id: `link-${i}`,
        label: `${link.label}: ${link.text} (opens in a new tab)`,
        kind: 'link',
        url: link.url,
      }));
      defs = [
        ...links,
        { id: 'prev', label: 'Previous page', kind: 'arrow' },
        { id: 'next', label: 'Next page', kind: 'arrow' },
        { id: 'back', label: `‹  ${PROJECT_LISTS[content.parent].label}`, kind: 'back' },
      ];
    } else if (content.list) {
      // One page of cards, then prev / next when there is more than one page.
      const start = pageIndex * CARDS_PER_PAGE;
      defs = [
        ...content.items.slice(start, start + CARDS_PER_PAGE),
        ...(listPageCount(contentId) > 1
          ? [{ id: 'prev', label: 'Previous page of projects', kind: 'arrow' }, { id: 'next', label: 'Next page of projects', kind: 'arrow' }]
          : []),
        { id: 'back', label: '‹  Back', kind: 'back' },
      ];
    } else {
      defs = content.back ? [...content.items, { id: 'back', label: '‹  Back', kind: 'back' }] : content.items;
    }
    items = defs.map(def => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.id = def.id;
      button.textContent = def.kind === 'back'
        ? (content.pages ? `Back to ${PROJECT_LISTS[content.parent].label.toLowerCase()}` : 'Back')
        : def.label;
      return { ...def, page: Boolean(content.pages), button, hover: 0, press: 0, disabled: false };
    });
    menu.replaceChildren(...items.map(item => item.button));
    syncPageState();
  }

  // The arrows go dim at the first and last page; the hidden buttons say so too.
  function syncPageState() {
    const pages = CONTENT[contentId].pages;
    if (!isPaged()) return;
    const count = pageCount();
    if (pages) {
      // The page itself is drawn into a texture, so screen readers get its words (and the page number) here.
      const page = pages[pageIndex];
      pageStatus.textContent = `${CONTENT[contentId].title}, page ${pageIndex + 1} of ${pages.length}. ${page.heading}. ${page.lead ?? ''} ${pageSections(page).map((section) => [section.heading && `${section.heading}.`, section.text, ...(section.bullets ?? []).map((bullet) => `${bulletText(bullet)}.`)].filter(Boolean).join(' ')).join(' ')} ${(page.links ?? []).map((link) => `${link.label}: ${link.text}.`).join(' ')}`;
    } else {
      pageStatus.textContent = `${PROJECT_LISTS[contentId].label}, page ${pageIndex + 1} of ${count}.`;
    }
    if (!pageStatus.isConnected) menu.append(pageStatus);
    for (const item of items) {
      if (item.id === 'prev') item.disabled = pageIndex <= 0;
      if (item.id === 'next') item.disabled = pageIndex >= count - 1;
      if (item.kind === 'arrow') item.button.setAttribute('aria-disabled', String(item.disabled));
    }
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

  function stopVideo() {
    playing?.pause();
    playing = null;
    if (videoMesh) {
      videoMesh.material.alphaMap?.dispose();
      videoMesh = null; // geometry, material and texture go with panelParts
    }
  }

  // The page's picture and clip: planes under the page texture with the same rounded-corner alpha. They
  // don't slide on a page turn, they only fade in.
  function attachMedia(page) {
    const media = pageBoxes.media;
    if (!media || mediaMesh || !pageMesh) return;
    const entry = loadImage(page.image);
    if (!entry.ready) return;
    const alphaMap = mediaMask(media);
    const boxAspect = media.w / media.h;
    const still = new Texture(entry.img);
    still.colorSpace = SRGBColorSpace;
    still.anisotropy = 8;
    still.needsUpdate = true;
    coverCrop(still, media.aspect, boxAspect);
    const place = (mesh, z) => {
      mesh.position.set(-layout.width / 2 + media.x + media.w / 2, layout.height / 2 - media.y - media.h / 2, z);
      panelGroup.add(mesh);
      panelParts.push(mesh);
    };
    mediaMesh = new Mesh(
      new PlaneGeometry(media.w, media.h),
      new MeshBasicMaterial({ map: still, alphaMap, transparent: true, depthWrite: false, opacity: 0 }),
    );
    mediaMesh.renderOrder = 1.3;
    place(mediaMesh, 0.002);
    if (!page.video || reducedMotion.matches) return;
    const video = loadVideo(page.video);
    const texture = new VideoTexture(video);
    texture.colorSpace = SRGBColorSpace;
    coverCrop(texture, media.aspect, boxAspect); // the clips share their still's crop
    videoMesh = new Mesh(
      new PlaneGeometry(media.w, media.h),
      new MeshBasicMaterial({ map: texture, alphaMap: alphaMap.clone(), transparent: true, depthWrite: false, opacity: 0 }),
    );
    videoMesh.renderOrder = 1.4;
    videoMesh.userData.video = video;
    place(videoMesh, 0.003);
    playing = video;
    video.currentTime = 0;
    video.play().catch(() => {}); // muted, so autoplay is allowed; if not, the still picture stays
  }

  function disposePanel() {
    stopVideo();
    for (const part of panelParts) {
      part.parent?.remove(part);
      part.geometry.dispose();
      for (const material of [].concat(part.material)) {
        material.map?.dispose();
        material.alphaMap?.dispose();
        material.dispose();
      }
    }
    panelParts = [];
    pageMesh = null;
    mediaMesh = null;
    pageFrame = null;
    pagePaint = null;
    buttonRects.length = 0;
  }

  function buildPanel(name) {
    disposePanel();
    layoutName = name;
    builtContent = contentId;
    const content = CONTENT[contentId];
    layout = LAYOUTS[name];
    const listPaged = Boolean(content.list) && pageCount() > 1;
    const baseWidth = 1024;
    const background = new Mesh(
      new PlaneGeometry(layout.width, layout.height),
      new MeshBasicMaterial({
        map: makeTexture(baseWidth, baseWidth * layout.height / layout.width, (ctx, w, h) => {
          drawPanel(ctx, w, h, layout, content);
          if (listPaged) drawListFooter(ctx, w, h, layout, pageIndex, pageCount());
        }),
        transparent: true,
        depthWrite: false,
      }),
    );
    background.renderOrder = 1;
    background.userData.opacity = 1;
    panelGroup.add(background);
    panelParts.push(background);

    const pad = 0.06;
    if (content.pages) {
      // The page texture covers the whole panel; the panel itself draws the title and header line.
      const boxWidth = layout.width;
      const boxHeight = layout.height;
      const page = content.pages[pageIndex];
      const index = pageIndex;
      const { texture, paint } = makePageTexture(boxWidth, boxHeight, (ctx, w, h, unit) => {
        drawProjectPage(ctx, w, h, layout, content, index, unit);
      });
      pageMesh = new Mesh(
        new PlaneGeometry(boxWidth, boxHeight),
        new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
      );
      pageMesh.renderOrder = 1.5;
      pageMesh.position.set(0, 0, 0.006);
      pageFrame = { unit: texture.image.width / boxWidth, left: -boxWidth / 2, top: pageMesh.position.y + boxHeight / 2 };
      pageMesh.userData.baseX = 0;
      panelGroup.add(pageMesh);
      panelParts.push(pageMesh);
      pagePaint = paint;
      // Images that were still loading repaint the page when they arrive (and then the clip can go on top).
      if (page.image) {
        const entry = loadImage(page.image);
        if (!entry.ready) {
          entry.promise.then(() => {
            if (pageMesh && pagePaint === paint) {
              paint();
              attachMedia(page);
            }
          });
        } else {
          attachMedia(page);
        }
      }
    }
    const gap = layout.columns === 3 ? 0.045 : 0.05;
    const gridWidth = layout.width - pad * 2;
    // A paged list keeps a footer row free for its arrows and page counter.
    const footer = listPaged ? PAGE_FOOTER + PAGE_BOTTOM - pad * 0.8 + gap * 0.5 : 0;
    const gridHeight = layout.height - layout.header - pad * 0.8 - gap * 0.5 - footer;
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
      if (item.kind === 'arrow') {
        // Previous / next flank the page counter at the bottom centre (the controller covers the corners).
        // A wide project page has them at the bottom left, beside "1 / 3" and the next page's heading.
        const pagerLeft = item.page && layout.width > 1;
        const size = pagerLeft ? PAGER_ARROW : ARROW_SIZE;
        const x = pagerLeft
          ? -layout.width / 2 + 0.06 + size / 2 + (item.id === 'next' ? size + 0.012 : 0)
          : (item.id === 'next' ? 1 : -1) * 0.21;
        const y = pagerLeft ? layout.height / 2 - PAGER_Y : -layout.height / 2 + PAGE_BOTTOM + PAGE_FOOTER / 2;
        item.idle = make(false, 2, size, size);
        item.glow = make(true, 3, size, size);
        item.base = new Vector3(x, y, 0.012);
        item.rect = { x, y, w: size, h: size };
        buttonRects.push(item.rect);
        return;
      }
      if (item.kind === 'link') {
        // Over the address painted on the page (page-canvas pixels -> panel units).
        const box = pageFrame && pageBoxes.links[Number(item.id.slice(5))];
        if (!box) {
          item.idle = make(false, 2, 0.01, 0.01);
          item.glow = make(true, 3, 0.01, 0.01);
          item.base = new Vector3(0, 0, -1);
          item.rect = { x: 99, y: 99, w: 0, h: 0 };
          return;
        }
        const { unit, left, top } = pageFrame;
        // The link is a painted button already, so its box is the button.
        const w = box.w / unit;
        const h = box.h / unit;
        const x = left + (box.x + box.w / 2) / unit;
        const y = top - (box.y + box.h / 2) / unit;
        item.radius = box.r / box.w;
        item.flat = true;
        item.idle = make(false, 2, w, h);
        item.glow = make(true, 3, w, h);
        item.base = new Vector3(x, y, 0.009);
        item.rect = { x, y, w, h };
        buttonRects.push(item.rect);
        return;
      }
      if (item.kind === 'back') {
        // The back pill sits in the header, right-aligned. On wide panels it widens for a longer list name;
        // on tall (phone) panels the title needs the room, so the label shrinks to fit instead.
        const w = item.page && layout.width > 1 ? 0.18 : layout.width > 1 ? 0.25 * Math.max(1, item.label.length / 12) : 0.22;
        const h = item.page && layout.width > 1 ? 0.06 : 0.085;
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
  // Which lens the mouse is steering (0 left, 1 right; -1 not chosen yet). It sticks while the
  // mouse wanders over the nose or the other lens, so the controller never flips sides mid-move.
  let aimLens = -1;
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
    const widePanel = contentId !== 'menu' ? screenAspect > 1.05 : lensWidth >= 280;
    const wanted = `${isProject(contentId) ? 'detail-' : ''}${widePanel ? 'wide' : 'tall'}`;
    if (wanted !== layoutName || builtContent !== contentId) buildPanel(wanted);

    // The panel zooms with the lens, then settles (it only ever shrinks relative to the lens) to fill about
    // 90% of the screen height, always centred. `fit` converts screen-sized values into the (larger)
    // zoomed viewport's units.
    const halfHeight = TAN_HALF_FOV * PANEL_DISTANCE;
    const fit = height / 2 / rects[1].ry;
    const screenFit = Math.min((halfHeight * screenAspect * 2 * 0.92) / layout.width, (halfHeight * 2 * 0.9) / layout.height);
    panelFit = 1 + (Math.min(1, screenFit * fit) - 1) * blend;
    // The controller eases to a fixed on-screen size, nudged right and down once zoomed.
    // On a phone, a project's pages are text; a smaller controller leaves more of them readable.
    const screenHand = screenAspect > 1 ? 0.85 : isProject(contentId) ? 0.42 : 0.6;
    handScale = 1 + (screenHand * fit - 1) * blend;
    model.scale.setScalar(tune.scale * handScale);
    const nudge = (0.03 * fit * blend);
    handBase.set(
      HAND.x + ((HAND.x * screenAspect / 1.2) * fit - HAND.x) * blend + nudge * width / height,
      HAND.y + (HAND.y * fit - HAND.y) * blend - nudge,
      HAND.z,
    );
    panelBaseY = PANEL_Y;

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
    // First sighting: steer the lens nearest the pointer. After that, hand over to the other lens
    // only near its far edge, where both lenses agree the controller points at that side, so the
    // hand-over is seamless instead of swinging the controller to the opposite edge.
    if (aimLens < 0) aimLens = Math.abs(x - a.cx) <= Math.abs(x - b.cx) ? 0 : 1;
    else if (aimLens === 1 && x <= Math.max(a.cx - a.rx * 0.85, 4)) aimLens = 0;
    else if (aimLens === 0 && x >= Math.min(b.cx + b.rx * 0.85, innerWidth - 4)) aimLens = 1;
    const lens = aimLens ? b : a;
    inBridge = Math.abs(x - lens.cx) > lens.rx;
    aim.u = MathUtils.clamp((x - lens.cx) / lens.rx, -1.15, 1.15);
    aim.v = MathUtils.clamp(-(y - lens.cy) / lens.ry, -1.15, 1.15);
  }

  function aimAtItem(item) {
    aim.u = (item.rect.x * panelFit) / (TAN_HALF_FOV * PANEL_DISTANCE * viewAspect);
    aim.v = (item.rect.y * panelFit + panelBaseY) / (TAN_HALF_FOV * PANEL_DISTANCE);
  }

  function itemAt(x, y) {
    const pad = 0.014;
    return items.find(({ rect, disabled }) => !disabled && Math.abs(x - rect.x) <= rect.w / 2 + pad && Math.abs(y - rect.y) <= rect.h / 2 + pad) ?? null;
  }

  // Swap the panel between the Projects list and one project's pages. The glass stays; the words fade in.
  function openContent(id) {
    applyContent(id, { fade: !reducedMotion.matches });
    hovered = null;
    pressedItem = null;
    pressTarget = 0;
    focusedItem = null;
    // Build the new items' rectangles first: focusing a button aims the ray at its rectangle.
    if (running) layoutScene();
    if (aimMode === 'keyboard') {
      ((isProject(contentId) && items.find(item => item.id === 'next')) || items[0])?.button.focus({ preventScroll: true });
    }
  }

  function turnPage(step) {
    if (!isPaged()) return false;
    const next = MathUtils.clamp(pageIndex + step, 0, pageCount() - 1);
    if (next === pageIndex) return true;
    pageIndex = next;
    if (isList(contentId)) {
      listPage = next;
      itemFade = reducedMotion.matches ? 1 : 0; // the new cards ease in
      preloadListPage();
    }
    pageDirection = step > 0 ? 1 : -1;
    pageFade = reducedMotion.matches ? 1 : 0;
    // Each page has its own links, so the buttons are rebuilt; keep keyboard focus on the same button.
    const focusedId = items.find(item => item.button === document.activeElement)?.id;
    makeItems();
    hovered = null;
    focusedItem = null;
    if (running) buildPanel(layoutName);
    const refocus = focusedId && (items.find(item => item.id === focusedId) ?? items.find(item => item.id === (step > 0 ? 'next' : 'prev')));
    if (refocus) refocus.button.focus({ preventScroll: true });
    return true;
  }

  function select(item) {
    if (stopping || !running || item.disabled) return;
    if (isProject(contentId)) {
      // Inside a project the arrows turn pages and Back returns to the list; none of it leaves the headset.
      if (item.kind === 'link') window.open(item.url, '_blank', 'noopener');
      else if (item.id === 'next') turnPage(1);
      else if (item.id === 'prev') turnPage(-1);
      else if (item.id === 'back') openContent(CONTENT[contentId].parent);
      return;
    }
    if (item.kind === 'arrow') {
      turnPage(item.id === 'next' ? 1 : -1);
      return;
    }
    if (isProject(item.id)) openContent(item.id);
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
    if (isProject(contentId) && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
      // Inside a project, Left and Right turn pages (the buttons are only a few, reached with Tab).
      event.preventDefault();
      turnPage(event.key === 'ArrowRight' ? 1 : -1);
      return;
    }
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: layout.columns, ArrowUp: -layout.columns }[event.key];
    if (!step) return;
    const next = items[index + step];
    if (!next) return; // let ArrowUp on the top row fall through to the global "leave" shortcut
    event.preventDefault();
    next.button.focus({ preventScroll: true });
  };

  const onPageKey = event => {
    if (!isPaged() || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (menu.contains(event.target)) return; // the hidden buttons handle their own arrow keys
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      turnPage(1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      turnPage(-1);
    }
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
    pageFade = reducedMotion.matches ? 1 : Math.min(1, pageFade + dt / 0.32);
    itemFade = reducedMotion.matches ? 1 : Math.min(1, itemFade + dt / 0.28);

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
      // A link lights up in place over its painted button; lifting or scaling it would show two boxes.
      const lift = item.flat ? 0 : item.hover * 0.045 - pressed * 0.025;
      const scale = item.flat ? 1 : 1 + item.hover * 0.045 - pressed * 0.05;
      for (const mesh of [item.idle, item.glow]) {
        mesh.position.set(item.base.x, item.base.y, item.base.z + lift);
        mesh.scale.setScalar(scale);
      }
      item.idle.material.opacity = presence * itemFade;
      item.glow.material.opacity = presence * itemFade * item.hover;
    }
    panelParts[0].material.opacity = presence;
    if (pageMesh) {
      // A new page eases in, sliding a little in the direction of travel.
      const eased = 1 - (1 - pageFade) ** 3;
      pageMesh.material.opacity = presence * eased;
      pageMesh.position.x = pageDirection * 0.05 * (1 - eased);
      // The clip shows once it has a frame; until then the still picture under it is the poster.
      const clipReady = Boolean(videoMesh) && videoMesh.userData.video.readyState >= 2;
      if (videoMesh) videoMesh.material.opacity = clipReady ? presence * eased : 0;
      // The still hides under a playing clip.
      if (mediaMesh) mediaMesh.material.opacity = clipReady ? 0 : presence * eased;
    }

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
    playing?.pause();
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
    addEventListener('keydown', onPageKey);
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
    removeEventListener('keydown', onPageKey);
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
      aimLens = -1;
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
      // The zoom keeps asking for its list; that must not pull a visitor out of a project's pages.
      if (isList(id) && isProject(contentId)) return;
      applyContent(id);
      hovered = null;
      focusedItem = null;
      pressedItem = null;
      pressTarget = 0;
      if (running) layoutScene();
    },
    // Escape, scroll up (on a project's first page) and a downward flick call this first: inside a project it goes back to the list it
    // came from and returns true; anywhere else it does nothing and returns false.
    stepBack() {
      if (!running || stopping || !isProject(contentId)) return false;
      openContent(CONTENT[contentId].parent);
      return true;
    },
    // A scroll inside a project or the Projects list turns its pages (down = next, up = previous).
    // Returns false when it does nothing here: in the main menu, or scrolling up on the first page
    // (from a project that steps back to the list, from the list it zooms back out).
    scrollPage(step) {
      if (!running || stopping || !isPaged() || !(isProject(contentId) || isList(contentId))) return false;
      if (step < 0 && pageIndex === 0) return false;
      turnPage(step);
      return true;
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
