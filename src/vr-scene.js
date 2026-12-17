import {
  AddEquation,
  CanvasTexture,
  CubeUVReflectionMapping,
  DataTexture,
  HalfFloatType,
  LinearFilter,
  LinearSRGBColorSpace,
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

import { LENS, lensRects } from './lens-geometry.js';
import { PROJECT_DETAILS, PROJECT_GROUPS, PROJECT_ORDER, projectPreview } from './project-data.js';
import { PROJECT_LISTS, ZOOM_PANELS } from './project-lists.js';
import { EXPERIENCE, EXPERIENCE_DEFAULT, EXPERIENCE_INTRO } from './experience-data.js';
import { RESUME_SHEET } from './resume-data.js';
import { PROJECT_KINDS, SKILLS } from './skills-data.js';
import { CONTACT } from './contact-data.js';
import { sendContact } from './contact-send.js';
import { clipURL } from './project-media.js';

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
  'gallery-wide': { width: 1.5, height: 0.86, columns: 3, rows: 2, header: 0.126 },
  'gallery-tall': { width: 0.92, height: 1.34, columns: 2, rows: 3, header: 0.15 },
  'detail-wide': { width: 1.5, height: 0.86, columns: 3, rows: 1, header: 0.16 },
  // Skills on a wide screen: narrower, since its project cards need less room than a page.
  'skills-wide': { width: 1.32, height: 0.86, columns: 3, rows: 1, header: 0.16 },
  'detail-tall': { width: 0.92, height: 1.34, columns: 3, rows: 1, header: 0.15 },
};
const ARROW_SIZE = 0.092;
const PAGE_BOTTOM = 0.02; // gap between the page area and the panel's bottom edge
const PAGE_FOOTER = 0.116; // height of the page counter row inside the page area
const GALLERY_FOOTER = 0.134;

function galleryGrid(layout, paged) {
  const pad = layout.width > 1 ? 0.06 : 0.048;
  const gap = layout.width > 1 ? 0.032 : 0.026;
  const footer = paged ? GALLERY_FOOTER : pad;
  return {
    pad, gap,
    backW: layout.width > 1 ? 0.152 : 0.19,
    backH: layout.width > 1 ? 0.055 : 0.074,
    width: (layout.width - pad * 2 - gap * (layout.columns - 1)) / layout.columns,
    height: (layout.height - layout.header - footer - gap * layout.rows) / layout.rows,
  };
}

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

  const headerHeight = ((content.pages && layout.width > 1 ? LAYOUTS['gallery-wide'].header : layout.header) / layout.height) * h;
  const pad = ((content.list && layout.width < 1 ? 0.048 : 0.06) / layout.width) * w;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.textBaseline = 'middle';
  if (content.pages || content.timeline || content.skills || content.contact) {
    // A project's (and the timeline's, Skills' and Contact's) title is smaller and more tracked than a menu's or list's.
    const px = (layout.height > 1 ? 0.04 : 0.034) * (w / layout.width);
    ctx.font = `800 ${px}px ${FONT}`;
    spacedText(ctx, content.title, pad, headerHeight * 0.55, px * 0.2);
  } else {
    ctx.font = `800 ${headerHeight * 0.30}px ${FONT}`;
    spacedText(ctx, content.title, pad, headerHeight * 0.55, headerHeight * 0.05);
  }
  if (layout.width > 1 && content.subtitle) {
    ctx.fillStyle = '#c5dbff';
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

// Arrow textures are drawn on a canvas this much larger than the circle, so the hover glow isn't clipped square.
const ARROW_MARGIN = 1.3;

// A project page's arrows: next is filled, previous is an outline; a dim arrow stays visible.
function drawPagerArrow(ctx, w, h, { id, disabled }, hovered) {
  const size = Math.min(w, h) / ARROW_MARGIN;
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
  const size = Math.min(w, h) / ARROW_MARGIN;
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

function drawPreview(ctx, w, h, label, image, contain, tall) {
  const caption = h * (tall ? 0.25 : 0.2);
  const preview = h - caption;
  const radius = w * 0.055;
  ctx.save();
  roundedRect(ctx, 2, 2, w - 4, h - 4, radius);
  ctx.clip();
  ctx.fillStyle = '#101a2c';
  ctx.fillRect(0, 0, w, h);
  if (image) {
    const sx = w / image.naturalWidth;
    const sy = preview / image.naturalHeight;
    const scale = contain ? Math.min(sx, sy) : Math.max(sx, sy);
    const iw = scale * image.naturalWidth;
    const ih = scale * image.naturalHeight;
    ctx.drawImage(image, (w - iw) / 2, (preview - ih) / 2, iw, ih);
  }
  ctx.fillStyle = '#26334b';
  ctx.fillRect(0, preview, w, caption);
  ctx.fillStyle = '#f7faff';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  fitFont(ctx, label, 700, caption * 0.52, w * 0.92);
  centeredText(ctx, label, w / 2, preview + caption / 2);
  ctx.restore();
  ctx.strokeStyle = 'rgba(208, 225, 255, 0.44)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

// Align the visible ink, including descenders. Canvas 'middle' uses the font's em box.
function centeredText(ctx, label, cx, cy) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText(label);
  ctx.fillText(label, cx + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2,
    cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  ctx.restore();
}

function drawButton(ctx, w, h, item, hovered) {
  const { id, icon, label, kind } = item;
  if (kind === 'preview') {
    roundedRect(ctx, 0, 0, w, h, w * 0.055);
    ctx.clip();
    roundedRect(ctx, 3, 3, w - 6, h - 6, w * 0.055);
    ctx.shadowColor = '#6394ff';
    ctx.shadowBlur = 16;
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#b5d3ff';
    ctx.stroke();
    return;
  }
  if (kind === 'arrow') {
    if (item.page) drawPagerArrow(ctx, w, h, item, hovered);
    else drawArrowButton(ctx, w, h, item, hovered);
    return;
  }
  if (kind === 'node') {
    drawNode(ctx, w, h, item, hovered);
    return;
  }
  if (kind === 'card') return; // the card itself tilts and flips instead
  if (kind === 'link' || kind === 'goto' || kind === 'skill' || kind === 'work' || kind === 'field' || kind === 'send' || kind === 'tile') {
    // The button itself is painted on the page; this only lights it up, exactly over its outline
    // (same corners, no lift or scale, so the two never show as offset boxes).
    if (!hovered) return;
    const radius = w * (item.radius ?? 0.04);
    const top = item.fieldTop ? w * item.fieldTop : 1.5;
    roundedRect(ctx, 1.5, top, w - 3, h - top - 1.5, radius);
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
    const title = label.replace(/^‹\s*/, '');
    fitFont(ctx, title, 700, h * 0.4, w * 0.84 - h * 0.45);
    const groupWidth = ctx.measureText(title).width + h * 0.45;
    const left = (w - groupWidth) / 2;
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = h * 0.055;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(left + h * 0.14, h * 0.36);
    ctx.lineTo(left, h / 2);
    ctx.lineTo(left + h * 0.14, h * 0.64);
    ctx.stroke();
    centeredText(ctx, title, w / 2 + h * 0.225, h / 2);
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

  let size = h * 0.18;
  ctx.font = `700 ${size}px ${FONT}`;
  while (size > 8 && ctx.measureText(label).width > w * 0.84) {
    size -= 1;
    ctx.font = `700 ${size}px ${FONT}`;
  }
  ctx.fillStyle = hovered ? '#ffffff' : 'rgba(240, 245, 255, 0.92)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  centeredText(ctx, label, w / 2, h * 0.77);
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
    video.src = clipURL(src);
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
      img.decoding = 'async';
      img.onload = async () => {
        try { await img.decode(); } catch { /* The loaded image remains usable. */ }
        entry.ready = true;
        resolve(entry);
      };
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
function flowPage(ctx, page, tags, rect, unit, scale, draw, links) {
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
        centeredText(ctx, tag, cursor + pillWidth / 2, y + pillHeight / 2);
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
        ctx.fillStyle = '#c5dbff';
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
    const measure = link => {
      const glyph = link.download ? '↓' : '↗';
      ctx.font = font(800, arrowPx);
      const arrowWidth = ctx.measureText(glyph).width;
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
      return { glyph, arrowWidth, label, addressPx, boxWidth: padX * 2 + inner + gapX + arrowWidth };
    };
    // `equalLinks` (the resume's two buttons): every button as wide as the widest.
    const equalWidth = page.equalLinks ? Math.max(...page.links.map(link => measure(link).boxWidth)) : 0;
    for (const link of page.links) {
      const { glyph, arrowWidth, label, addressPx, boxWidth: ownWidth } = measure(link);
      const boxWidth = Math.max(ownWidth, equalWidth);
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
        centeredText(ctx, glyph, x + boxWidth - padX - arrowWidth / 2, y + boxHeight / 2);
        ctx.textBaseline = 'top';
        links.push({ x, y, w: boxWidth, h: boxHeight, r: 0.014 * s });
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
function drawProjectPage(ctx, w, h, layout, content, index, unit, pageBoxes) {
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
  flowPage(ctx, page, content.tags, textRect, unit, scale, true, pageBoxes.links);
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
  const footerHeight = GALLERY_FOOTER * unit;
  const footerTop = h - footerHeight;
  const centerX = w / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(225, 235, 255, 0.82)';
  ctx.font = font(700, (layout.width > 1 ? 0.025 : 0.028) * unit);
  spacedText(ctx, `${index + 1} / ${count}`, centerX, footerTop + footerHeight * 0.34, 0.002 * unit, 'center');
  const pitch = 0.024 * unit;
  const dotY = footerTop + footerHeight * 0.74;
  for (let i = 0; i < count; i++) {
    const x = centerX + (i - (count - 1) / 2) * pitch;
    const active = i === index;
    const dotWidth = active ? 0.019 * unit : 0.009 * unit;
    roundedRect(ctx, x - dotWidth / 2, dotY - 0.0045 * unit, dotWidth, 0.009 * unit, 0.0045 * unit);
    ctx.fillStyle = active ? 'rgba(255, 255, 255, 0.95)' : 'rgba(255, 255, 255, 0.3)';
    ctx.fill();
  }
}

// ---- Experience timeline (experience-data.js) ------------------------------------------------------
//
// One line in one colour. Education runs along the middle; anything that ran at the same time splits
// into a lane above or below and merges back when it ended; ongoing things run on to NOW. The lines and
// their labels are one texture, drawn on with a left-to-right (top-to-bottom on a phone) reveal in the
// shader, so the draw-in costs nothing per frame. The logos are buttons over it; the chosen entry's card
// (and its photos, when it has any) is its own texture, repainted only when the choice changes.

const LINE = 'rgba(160, 188, 255, 0.95)';
const LINE_GLOW = 'rgba(120, 175, 255, 0.55)';
// Panel units. `start` / `length` run along the time axis, `main` is the middle line across it.
const TIMELINE = {
  wide: {
    // The line stops short of the right edge: the controller rests in the bottom right corner.
    axis: 'x', start: 0.08, length: 0.98, main: 0.665, lane: 0.088, node: 0.034, rise: 0.055,
    intro: { x: 0.06, y: 0.205, w: 0.7 },
    card: { x: 0.84, y: 0.185, w: 0.6, h: 0.3 },
    photos: { x: 0.06, y: 0.185, w: 0.72, h: 0.285 },
  },
  tall: {
    axis: 'y', start: 0.235, length: 0.535, main: 0.46, lane: 0.13, node: 0.036, rise: 0.07,
    intro: null,
    card: { x: 0.06, y: 0.855, w: 0.8, h: 0.43 },
    photos: { x: 0.56, y: 0.875, w: 0.28, h: 0.2 },
  },
};
const timelineGeometry = layout => TIMELINE[layout.width > 1 ? 'wide' : 'tall'];
const ENTRY_INDEX = new Map(EXPERIENCE.map((entry, index) => [entry.id, index]));
const entryById = id => EXPERIENCE[ENTRY_INDEX.get(id)];

// (t along time, lane across it) -> panel units.
function timelinePoint(geo, t, lane) {
  const along = geo.start + t * geo.length;
  const across = geo.main - lane * geo.lane * (geo.axis === 'x' ? 1 : -1);
  return geo.axis === 'x' ? { x: along, y: across } : { x: across, y: along };
}

// The S-curves of a branch, as path commands in (t, lane): leave the line, run along the lane, rejoin it.
// A branch that is still going on (to: 1) never rejoins: it runs along its lane to its own NOW point.
const ongoing = branch => branch.to >= 1;
function branchCommands(geo, branch, lane) {
  const rise = Math.min(geo.rise / geo.length, (branch.to - branch.from) / 2);
  const { from, to } = branch;
  const leave = [
    ['M', from, 0],
    ['C', from + rise / 2, 0, from + rise / 2, lane, from + rise, lane],
  ];
  if (ongoing(branch)) return [...leave, ['L', 1, lane]];
  return [
    ...leave,
    ['L', to - rise, lane],
    ['C', to - rise / 2, lane, to - rise / 2, 0, to, 0],
  ];
}

// Where an entry's logo sits along the time axis. A branch's logo sits in the middle of the straight
// stretch of its lane (for one still going on, between where it levels out and NOW, kept clear of the NOW
// dot); an entry on the middle line uses its own `t`.
function entryT(geo, entry) {
  const { branch } = entry;
  if (!branch) return entry.t;
  if (!ongoing(branch)) return (branch.from + branch.to) / 2;
  const level = branch.from + Math.min(geo.rise / geo.length, (branch.to - branch.from) / 2);
  return Math.max(level, Math.min((level + 1) / 2, 1 - (geo.node + 0.03) / geo.length));
}

// The NOW points: the end of the education line and of every lane still going on.
const nowPoints = geo => [
  timelinePoint(geo, 1, 0),
  ...EXPERIENCE.filter(entry => entry.branch && ongoing(entry.branch)).map(entry => timelinePoint(geo, 1, entry.lane)),
];

function tracePath(ctx, geo, unit, commands) {
  ctx.beginPath();
  for (const [op, ...v] of commands) {
    const points = [];
    for (let i = 0; i < v.length; i += 2) {
      const p = timelinePoint(geo, v[i], v[i + 1]);
      points.push(p.x * unit, p.y * unit);
    }
    if (op === 'M') ctx.moveTo(...points);
    else if (op === 'L') ctx.lineTo(...points);
    else ctx.bezierCurveTo(...points);
  }
}

// The stretch of line an entry owns: its branch, or its part of the education line.
const entryCommands = (geo, entry) => (entry.branch
  ? branchCommands(geo, entry.branch, entry.lane)
  : [['M', entry.segment.from, 0], ['L', entry.segment.to, 0]]);

function strokeGlow(ctx, unit, width, color, glow, blur) {
  ctx.save();
  ctx.lineWidth = width * unit;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.shadowColor = glow;
  ctx.shadowBlur = blur * unit;
  ctx.stroke();
  ctx.restore();
}

// The whole line, its labels and the NOW point, painted once per panel build.
function drawTimelineLines(ctx, geo, unit) {
  tracePath(ctx, geo, unit, [['M', 0, 0], ['L', 1, 0]]);
  strokeGlow(ctx, unit, 0.0042, LINE, LINE_GLOW, 0.012);
  for (const entry of EXPERIENCE) {
    if (!entry.branch) continue;
    tracePath(ctx, geo, unit, branchCommands(geo, entry.branch, entry.lane));
    strokeGlow(ctx, unit, 0.0042, LINE, LINE_GLOW, 0.012);
  }

  // NOW: a faint dashed marker through every line still going on, a bright dot where each one ends.
  const points = nowPoints(geo);
  const now = points[0];
  if (points.length > 1) {
    ctx.save();
    ctx.beginPath();
    for (const p of points) ctx.lineTo(p.x * unit, p.y * unit);
    ctx.setLineDash([0.006 * unit, 0.006 * unit]);
    ctx.lineWidth = 0.0022 * unit;
    ctx.strokeStyle = 'rgba(160, 188, 255, 0.5)';
    ctx.stroke();
    ctx.restore();
  }
  for (const p of points) {
    ctx.beginPath();
    ctx.arc(p.x * unit, p.y * unit, 0.011 * unit, 0, Math.PI * 2);
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(160, 200, 255, 0.95)';
    ctx.shadowBlur = 0.02 * unit;
    ctx.fill();
    ctx.restore();
  }
  ctx.font = font(700, 0.0145 * unit);
  ctx.fillStyle = PAGE.accent;
  ctx.textBaseline = 'top';
  // Under the education line's dot (on a phone, under the lowest point too: the line runs downwards).
  spacedText(ctx, 'NOW', now.x * unit, (Math.max(...points.map(p => p.y)) + 0.024) * unit, 0.0035 * unit, 'center');

  // Names and dates. Wide: on the middle line the name over the logo and the dates under it; in the lane
  // above both over it, in the lane below both under it. Phone: beside the logo, away from the lanes.
  const namePx = 0.0195;
  const yearPx = 0.015;
  for (const entry of EXPERIENCE) {
    const c = timelinePoint(geo, entryT(geo, entry), entry.lane);
    const r = geo.node;
    const nameFont = font(700, namePx * unit);
    const yearFont = font(600, yearPx * unit);
    let name;
    let years;
    let align = 'center';
    if (geo.axis === 'x') {
      if (entry.lane < 0) {
        name = { x: c.x, y: c.y + r + 0.012 };
        years = { x: c.x, y: name.y + namePx * 1.3 };
      } else if (entry.lane > 0) {
        // Both over the logo: under it, the dates would cross the branch's curves.
        years = { x: c.x, y: c.y - r - 0.011 - yearPx };
        name = { x: c.x, y: years.y - 0.005 - namePx };
      } else {
        name = { x: c.x, y: c.y - r - 0.012 - namePx };
        years = { x: c.x, y: c.y + r + 0.011 };
      }
    } else {
      const right = entry.lane > 0;
      align = right ? 'left' : 'right';
      const x = c.x + (right ? 1 : -1) * (r + 0.02);
      name = { x, y: c.y - namePx * 1.1 };
      years = { x, y: c.y + namePx * 0.25 };
    }
    ctx.textBaseline = 'top';
    ctx.font = nameFont;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.textAlign = align;
    ctx.fillText(entry.name, name.x * unit, name.y * unit);
    ctx.font = yearFont;
    ctx.fillStyle = 'rgba(205, 214, 232, 0.78)';
    spacedText(ctx, entry.years, years.x * unit, years.y * unit, 0.0012 * unit, align);
  }
}

// The chosen entry's stretch of line, a little brighter and wider in the same blue.
function drawTimelineHighlight(ctx, geo, unit, entry) {
  if (!entry) return;
  tracePath(ctx, geo, unit, entryCommands(geo, entry));
  strokeGlow(ctx, unit, 0.0068, 'rgba(206, 222, 255, 0.98)', 'rgba(130, 180, 255, 0.95)', 0.026);
}

// A logo button: a round badge on the line, a monogram, an image on white, or an icon.
function drawNode(ctx, w, h, item, hovered) {
  const logo = item.logo ?? {};
  const r = w * 0.33;
  const cx = w / 2;
  const cy = h / 2;
  const image = logo.image ? loadImage(logo.image) : null;
  const onWhite = Boolean(image?.ready) && !logo.cover;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  if (hovered) {
    ctx.shadowColor = 'rgba(120, 175, 255, 0.95)';
    ctx.shadowBlur = w * 0.12;
  }
  ctx.fillStyle = onWhite ? '#ffffff' : '#0f1626';
  ctx.fill();
  ctx.restore();
  if (image?.ready) {
    // A square mark on its own ground fills the badge; anything else sits whole on white.
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r * (logo.cover ? 1 : 0.94), 0, Math.PI * 2);
    ctx.clip();
    const { img } = image;
    const fit = logo.cover ? Math.max : Math.min;
    const size = logo.cover ? r * 2 : r * 1.5;
    const scale = fit(size / img.naturalWidth, size / img.naturalHeight);
    const iw = img.naturalWidth * scale;
    const ih = img.naturalHeight * scale;
    ctx.drawImage(img, cx - iw / 2, cy - ih / 2, iw, ih);
    ctx.restore();
  } else if (logo.icon === 'trophy') {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(r / 10, r / 10);
    ctx.fillStyle = hovered ? '#ffffff' : 'rgba(225, 235, 255, 0.95)';
    ctx.strokeStyle = ctx.fillStyle;
    ctx.lineWidth = 1.1;
    ctx.beginPath(); // cup
    ctx.moveTo(-3.6, -5);
    ctx.lineTo(3.6, -5);
    ctx.lineTo(3.6, -1.6);
    ctx.bezierCurveTo(3.6, 1.4, 1.6, 2.4, 0, 2.4);
    ctx.bezierCurveTo(-1.6, 2.4, -3.6, 1.4, -3.6, -1.6);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath(); // handles
    ctx.moveTo(-3.6, -4);
    ctx.bezierCurveTo(-6.2, -4, -6.2, -0.4, -3.2, 0);
    ctx.moveTo(3.6, -4);
    ctx.bezierCurveTo(6.2, -4, 6.2, -0.4, 3.2, 0);
    ctx.stroke();
    ctx.fillRect(-0.7, 2.2, 1.4, 2.2); // stem
    ctx.fillRect(-2.8, 4.2, 5.6, 1.3); // base
    ctx.restore();
  } else {
    let px = r * 0.62;
    ctx.font = font(800, px);
    const text = logo.text ?? item.label.slice(0, 2);
    while (px > 6 && ctx.measureText(text).width > r * 1.45) {
      px -= 1;
      ctx.font = font(800, px);
    }
    ctx.fillStyle = hovered ? '#ffffff' : 'rgba(227, 235, 255, 0.95)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    spacedText(ctx, text, cx, cy + px * 0.04, px * 0.04, 'center');
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = w * (hovered ? 0.03 : 0.024);
  ctx.strokeStyle = hovered ? '#eef3ff' : LINE;
  ctx.stroke();
}

// The intro at the top left: a short headline over one muted line.
function drawTimelineIntro(ctx, w, h, unit) {
  const headPx = 0.046 * unit;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  let y = 0;
  EXPERIENCE_INTRO.heading.forEach((line, i) => {
    ctx.font = font(i === 0 ? 800 : 300, headPx);
    ctx.fillStyle = i === 0 ? '#ffffff' : 'rgba(236, 242, 255, 0.9)';
    ctx.fillText(line, 0, y);
    y += headPx * 1.12;
  });
  y += 0.016 * unit;
  const px = 0.0185 * unit;
  ctx.font = font(500, px);
  ctx.fillStyle = PAGE.muted;
  for (const line of wrapText(ctx, EXPERIENCE_INTRO.text, w)) {
    ctx.fillText(line, 0, y);
    y += px * 1.4;
  }
}

// The chosen entry's card: kicker, title, place, bullets, then a button per linked project. Lays out
// (and paints when `draw`) at `scale`; returns the height used and the project buttons' boxes (canvas px).
function flowCard(ctx, entry, width, unit, scale, draw, textWidth = width) {
  const s = unit * scale;
  const pad = 0.026 * s;
  const inner = textWidth - pad * 2;
  const card = entry.card;
  const boxes = [];
  let y = pad;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  const kickerPx = 0.0128 * s;
  ctx.font = font(700, kickerPx);
  if (draw) {
    ctx.fillStyle = PAGE.accent;
    spacedText(ctx, card.kicker.toUpperCase(), pad, y, kickerPx * 0.16);
  }
  y += kickerPx * 1.3 + 0.01 * s;
  const titlePx = 0.029 * s;
  ctx.font = font(800, titlePx);
  for (const line of wrapText(ctx, card.title, inner)) {
    if (draw) {
      ctx.fillStyle = '#ffffff';
      ctx.fillText(line, pad, y);
    }
    y += titlePx * 1.12;
  }
  y += 0.004 * s;
  const orgPx = 0.017 * s;
  ctx.font = font(500, orgPx);
  for (const line of wrapText(ctx, card.org, inner)) {
    if (draw) {
      ctx.fillStyle = PAGE.muted;
      ctx.fillText(line, pad, y);
    }
    y += orgPx * 1.35;
  }
  const px = 0.0162 * s;
  const lineHeight = px * 1.42;
  const indent = 0.018 * s;
  if (card.bullets?.length) y += 0.012 * s;
  for (const bullet of card.bullets ?? []) {
    const lines = wrapRich(ctx, bullet, inner - indent, px);
    if (draw) {
      ctx.fillStyle = PAGE.accent;
      ctx.beginPath();
      ctx.arc(pad + 0.003 * s, y + lineHeight / 2, 0.003 * s, 0, Math.PI * 2);
      ctx.fill();
      lines.forEach((line, i) => {
        for (const item of line) {
          ctx.font = font(item.weight, px);
          ctx.fillStyle = PAGE.text;
          ctx.fillText(item.word, pad + indent + item.x, y + i * lineHeight + (lineHeight - px) / 2);
        }
      });
    }
    y += lines.length * lineHeight + 0.006 * s;
  }
  const projects = (card.projects ?? []).filter(id => PROJECT_DETAILS[id]);
  if (projects.length) {
    y += 0.012 * s;
    const labelPx = 0.0118 * s;
    ctx.font = font(700, labelPx);
    if (draw) {
      ctx.fillStyle = '#c5dbff';
      spacedText(ctx, projects.length > 1 ? 'SEE THE PROJECTS' : 'SEE THE PROJECT', pad, y, labelPx * 0.16);
    }
    y += labelPx * 1.3 + 0.008 * s;
    const pillPx = 0.0158 * s;
    const pillHeight = 0.04 * s;
    const padX = 0.016 * s;
    const gap = 0.01 * s;
    let x = pad;
    for (const id of projects) {
      const label = `${PROJECT_DETAILS[id].card.label}  ›`;
      ctx.font = font(700, pillPx);
      const pillWidth = ctx.measureText(label).width + padX * 2;
      if (x > pad && x + pillWidth > width - pad) {
        x = pad;
        y += pillHeight + gap;
      }
      if (draw) {
        roundedRect(ctx, x, y, pillWidth, pillHeight, pillHeight / 2);
        ctx.fillStyle = 'rgba(120, 160, 255, 0.14)';
        ctx.fill();
        ctx.lineWidth = Math.max(1.5, 0.0015 * s);
        ctx.strokeStyle = 'rgba(143, 180, 255, 0.6)';
        ctx.stroke();
        ctx.fillStyle = '#ffffff';
        ctx.textBaseline = 'middle';
        centeredText(ctx, label, x + pillWidth / 2, y + pillHeight / 2);
        ctx.textBaseline = 'top';
      }
      boxes.push({ id, x, y, w: pillWidth, h: pillHeight, r: pillHeight / 2 });
      x += pillWidth + gap;
    }
    y += pillHeight;
  }
  return { height: y + pad, boxes };
}

// The card's glass under its words, as tall as the words need.
function drawCardGlass(ctx, width, height, unit) {
  roundedRect(ctx, 2, 2, width - 4, height - 4, 0.018 * unit);
  const body = ctx.createLinearGradient(0, 0, 0, height);
  body.addColorStop(0, 'rgba(40, 52, 82, 0.92)');
  body.addColorStop(1, 'rgba(14, 19, 33, 0.94)');
  ctx.fillStyle = body;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(176, 208, 255, 0.42)';
  ctx.stroke();
}

// One type size for every card: the largest at which the longest card fits its box.
function cardScale(ctx, width, height, unit, photoWidth) {
  let scale = 1;
  for (const entry of EXPERIENCE) {
    const textWidth = entry.photos?.length ? width - photoWidth : width;
    while (scale > 0.6 && flowCard(ctx, entry, width, unit, scale, false, textWidth).height > height) scale -= 0.02;
  }
  return scale;
}

// A photo as a print: the picture on a paper border, its caption under it.
function drawPrint(ctx, w, h, img, caption) {
  ctx.fillStyle = '#f2efe8';
  roundedRect(ctx, 0, 0, w, h, w * 0.012);
  ctx.fill();
  const border = w * 0.045;
  const bottom = caption ? h * 0.15 : border;
  const boxW = w - border * 2;
  const boxH = h - border - bottom;
  const aspect = img.naturalWidth / img.naturalHeight;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  if (aspect > boxW / boxH) sw = sh * (boxW / boxH);
  else sh = sw / (boxW / boxH);
  ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, border, border, boxW, boxH);
  if (caption) {
    let px = bottom * 0.42;
    ctx.font = `italic 600 ${px}px ${FONT}`;
    while (px > 8 && ctx.measureText(caption).width > boxW) {
      px -= 1;
      ctx.font = `italic 600 ${px}px ${FONT}`;
    }
    ctx.fillStyle = 'rgba(40, 44, 56, 0.85)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(caption, w / 2, h - bottom / 2 - border * 0.1);
  }
}

// A material that only shows its texture behind the draw-in front (uv x on wide panels, uv y on a
// phone), so the line draws itself with no repaint.
// ---- Skills (skills-data.js) ------------------------------------------------------------------------
//
// Two framed boxes: MY SKILLS on the left (a row per skill with its project count) and MY PROJECTS on the
// right (a card per project with its picture, name and a short line on what it is), joined by threads.
// Everything is in panel units from the panel's top left corner. The layers, back to front: boxes and
// rows, faint threads, lit threads, the project cards (opaque, so threads run behind them, never over),
// then the selection overlay (dims what is unrelated, outlines what is lit), then the summary chip.
const SKILL_LAYOUT = {
  wide: {
    // Two columns of projects (the owner's request); the chip sits in the middle, under the threads.
    skills: { x: 0.05, y: 0.178, w: 0.32, h: 0.632 },
    projects: { x: 0.69, y: 0.178, w: 0.58, h: 0.632 },
    columns: 2,
    chip: { x: 0.381, y: 0.677, w: 0.298, h: 0.133 },
    type: { head: 0.0175, sub: 0.015, label: 0.0145, name: 0.0205, count: 0.015, card: 0.018, kind: 0.014, kicker: 0.0135, line: 0.016 },
  },
  tall: {
    // Mirrored on a phone: the projects run down the left, the skills end above the controller on the right.
    skills: { x: 0.56, y: 0.29, w: 0.32, h: 0.69 },
    projects: { x: 0.04, y: 0.29, w: 0.4, h: 0.98 },
    columns: 1,
    mirror: true,
    chip: { x: 0.04, y: 0.172, w: 0.84, h: 0.098 },
    type: { head: 0.024, sub: 0.0175, label: 0.0155, name: 0.025, count: 0.017, card: 0.0235, kind: 0, kicker: 0.021, line: 0.0235 },
  },
};
const SKILL_INDEX = new Map(SKILLS.map((skill, index) => [skill.id, index]));
const skillById = id => SKILLS[SKILL_INDEX.get(id)];
const skillsOf = projectId => SKILLS.filter(skill => skill.projects.includes(projectId));
const projectLabel = id => PROJECT_DETAILS[id].card.label;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const listWords = words => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`);
const SKILL_BOX = 'rgba(12, 18, 32, 0.5)';
const SKILL_VEIL = 'rgba(19, 25, 42, 0.72)'; // over a skill row that is not lit (matches the box behind it)
const CARD_FILL = '#141c30';
const CARD_VEIL = 'rgba(20, 28, 48, 0.72)'; // over a project card that is not lit

function skillsGeometry(layout) {
  const base = SKILL_LAYOUT[layout.width > 1 ? 'wide' : 'tall'];
  const { skills: box, projects: list, columns } = base;
  const inset = 0.022;
  // The skills box: the column labels, a rule, then one row per skill.
  const rowTop = box.y + 0.062;
  const rowStep = (box.y + box.h - 0.016 - rowTop) / SKILLS.length;
  const rows = SKILLS.map((skill, i) => ({ skill, x: box.x + inset * 0.55, y: rowTop + i * rowStep, w: box.w - inset * 1.1, h: rowStep }));
  // The projects box: heading and a line under it, then the cards (PROJECT_ORDER, left to right).
  const gap = 0.012;
  const cardTop = list.y + 0.078;
  const perColumn = Math.ceil(PROJECT_ORDER.length / columns);
  const cardStep = (list.y + list.h - inset * 0.8 - cardTop) / perColumn;
  const cardW = (list.w - inset * 2 - gap * (columns - 1)) / columns;
  const cards = PROJECT_ORDER.map((id, i) => ({
    id,
    x: list.x + inset + (i % columns) * (cardW + gap),
    y: cardTop + Math.floor(i / columns) * cardStep,
    w: cardW,
    h: cardStep - gap * 0.55,
  }));
  // Threads leave the skills box on the side facing the projects and end on the facing edge of a card.
  const mirror = Boolean(base.mirror);
  const port = mirror ? box.x : box.x + box.w;
  const reach = mirror ? port - (list.x + list.w) : list.x - port;
  const anchor = card => (mirror ? card.x + card.w : card.x);
  return { ...base, mirror, inset, rows, cards, cardStep, port, reach, anchor };
}

// Draws text at `px`, shrunk until it fits `maxWidth`.
function fitText(ctx, text, x, y, px, weight, maxWidth, align = 'left', spacing = 0) {
  let size = px;
  ctx.font = font(weight, size);
  while (size > px * 0.6 && ctx.measureText(text).width + spacing * text.length > maxWidth) {
    size *= 0.95;
    ctx.font = font(weight, size);
  }
  if (spacing) spacedText(ctx, text, x, y, spacing * (size / px), align);
  else {
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
  }
}

// The boxes, their headings, the skill rows and the words between the boxes.
function drawSkillsBack(ctx, geo, unit) {
  const { type } = geo;
  const u = v => v * unit;
  ctx.textBaseline = 'middle';
  for (const box of [geo.skills, geo.projects]) {
    roundedRect(ctx, u(box.x), u(box.y), u(box.w), u(box.h), u(0.02));
    ctx.fillStyle = SKILL_BOX;
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, u(0.0012));
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.stroke();
  }
  const heading = (box, title, line) => {
    const x = u(box.x + geo.inset);
    const width = u(box.w - geo.inset * 2);
    ctx.fillStyle = PAGE.accent;
    fitText(ctx, title, x, u(box.y + 0.032), u(type.head), 800, width, 'left', u(type.head) * 0.16);
    ctx.fillStyle = 'rgba(205, 214, 232, 0.66)';
    fitText(ctx, line, x, u(box.y + 0.058), u(type.sub), 500, width);
  };
  heading(geo.projects, 'MY PROJECTS', `${PROJECT_ORDER.length} projects · click one to open it`);
  // Column labels over the rows: what the left column is, and what the number on the right means.
  const left = u(geo.skills.x + geo.inset);
  const right = u(geo.skills.x + geo.skills.w - geo.inset);
  ctx.fillStyle = '#bed3f9';
  ctx.font = font(700, u(type.label));
  spacedText(ctx, 'SKILLS', left, u(geo.skills.y + 0.03), u(type.label) * 0.14);
  spacedText(ctx, 'USED IN', right, u(geo.skills.y + 0.03), u(type.label) * 0.14, 'right');
  ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.fillRect(left, u(geo.skills.y + 0.046), right - left, Math.max(1, u(0.001)));
  for (const row of geo.rows) {
    const cy = u(row.y + row.h / 2);
    const count = plural(row.skill.projects.length, 'project');
    ctx.font = font(700, u(type.count));
    const countWidth = ctx.measureText(count).width;
    ctx.fillStyle = 'rgba(236, 242, 255, 0.9)';
    fitText(ctx, row.skill.name, left, cy, u(type.name), 600, right - left - countWidth - u(0.014));
    ctx.fillStyle = PAGE.accent;
    ctx.font = font(700, u(type.count));
    ctx.textAlign = 'right';
    ctx.fillText(count, right, cy);
    // The thread's socket on the box edge.
    ctx.beginPath();
    ctx.arc(u(geo.port), cy, u(0.0042), 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(143, 180, 255, 0.55)';
    ctx.fill();
  }
  ctx.textAlign = 'left';
}

// Threads from each skill's socket to the left edge of each of its projects' cards.
function skillLinks(geo, filter = () => true) {
  const links = [];
  geo.rows.forEach(row => {
    for (const id of row.skill.projects) {
      const card = geo.cards.find(candidate => candidate.id === id);
      if (card && filter(row.skill, id)) links.push({ row, card });
    }
  });
  return links;
}

function drawSkillThreads(ctx, geo, unit, links, lit) {
  const u = v => v * unit;
  const bend = u(geo.reach * 0.42) * (geo.mirror ? -1 : 1);
  ctx.lineCap = 'round';
  for (const { row, card } of links) {
    const x1 = u(geo.port);
    const y1 = u(row.y + row.h / 2);
    const x2 = u(geo.anchor(card));
    const y2 = u(card.y + card.h / 2);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.bezierCurveTo(x1 + bend, y1, x2 - bend, y2, x2, y2);
    if (lit) {
      ctx.shadowColor = LINE_GLOW;
      ctx.shadowBlur = u(0.012);
      ctx.lineWidth = Math.max(2, u(0.0026));
      ctx.strokeStyle = LINE;
    } else {
      ctx.lineWidth = Math.max(1, u(0.0013));
      ctx.strokeStyle = geo.mirror ? 'rgba(143, 180, 255, 0.11)' : 'rgba(143, 180, 255, 0.055)';
    }
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
}

// The project cards: opaque, so the threads behind them never show through.
function drawSkillCards(ctx, geo, unit) {
  const { type } = geo;
  const u = v => v * unit;
  ctx.textBaseline = 'middle';
  for (const card of geo.cards) {
    const x = u(card.x);
    const y = u(card.y);
    const w = u(card.w);
    const h = u(card.h);
    roundedRect(ctx, x, y, w, h, u(0.012));
    ctx.fillStyle = CARD_FILL;
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, u(0.0012));
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.stroke();
    // The project's first picture, cropped to a small square.
    const pad = h * 0.13;
    const side = h - pad * 2;
    const src = PROJECT_DETAILS[card.id].pages[0]?.image;
    const image = src ? imageCache.get(src) : null; // skillsTextures starts the loads
    ctx.save();
    roundedRect(ctx, x + pad, y + pad, side * 1.15, side, u(0.008));
    ctx.clip();
    if (image?.ready) {
      const { naturalWidth: iw, naturalHeight: ih } = image.img;
      const boxAspect = 1.15;
      const crop = iw / ih > boxAspect ? { w: ih * boxAspect, h: ih } : { w: iw, h: iw / boxAspect };
      ctx.drawImage(image.img, (iw - crop.w) / 2, (ih - crop.h) / 2, crop.w, crop.h, x + pad, y + pad, side * 1.15, side);
    } else {
      ctx.fillStyle = '#232c44';
      ctx.fillRect(x + pad, y + pad, side * 1.15, side);
    }
    ctx.restore();
    const textX = x + pad * 2 + side * 1.15;
    const textWidth = w - (textX - x) - u(0.022);
    ctx.fillStyle = 'rgba(236, 242, 255, 0.94)';
    if (type.kind) {
      fitText(ctx, projectLabel(card.id), textX, y + h * 0.36, u(type.card), 650, textWidth);
      ctx.fillStyle = '#bdcce4';
      fitText(ctx, PROJECT_KINDS[card.id] ?? '', textX, y + h * 0.7, u(type.kind), 500, textWidth);
    } else {
      fitText(ctx, projectLabel(card.id), textX, y + h / 2, u(type.card), 650, textWidth);
    }
  }
}

// What is lit: a skill and its projects, or a project and its skills.
function skillSelection(sel) {
  if (!sel) return null;
  if (sel.type === 'skill') {
    const skill = skillById(sel.id);
    return { skills: new Set([skill.id]), projects: new Set(skill.projects), filter: s => s.id === skill.id };
  }
  const skills = skillsOf(sel.id);
  return { skills: new Set(skills.map(skill => skill.id)), projects: new Set([sel.id]), filter: (s, id) => id === sel.id };
}

// Over the cards and rows: dims what is not lit, outlines what is, and marks the chosen one.
function drawSkillsOverlay(ctx, geo, unit, sel) {
  const lit = skillSelection(sel);
  if (!lit) return;
  const u = v => v * unit;
  for (const row of geo.rows) {
    const x = u(row.x);
    const y = u(row.y + row.h * 0.1);
    const w = u(row.w);
    const h = u(row.h * 0.8);
    roundedRect(ctx, x, y, w, h, h / 2);
    if (!lit.skills.has(row.skill.id)) {
      ctx.fillStyle = SKILL_VEIL;
      ctx.fill();
      continue;
    }
    const chosen = sel.type === 'skill';
    ctx.fillStyle = `rgba(143, 180, 255, ${chosen ? 0.16 : 0.1})`;
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, u(0.0016));
    ctx.strokeStyle = `rgba(143, 180, 255, ${chosen ? 0.7 : 0.45})`;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(u(geo.port), u(row.y + row.h / 2), u(0.0062), 0, Math.PI * 2);
    ctx.shadowColor = LINE_GLOW;
    ctx.shadowBlur = u(0.01);
    ctx.fillStyle = '#e4edff';
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  for (const card of geo.cards) {
    roundedRect(ctx, u(card.x), u(card.y), u(card.w), u(card.h), u(0.012));
    if (!lit.projects.has(card.id)) {
      ctx.fillStyle = CARD_VEIL;
      ctx.fill();
      continue;
    }
    const chosen = sel.type === 'work';
    ctx.shadowColor = LINE_GLOW;
    ctx.shadowBlur = u(chosen ? 0.014 : 0.008);
    ctx.lineWidth = Math.max(2, u(chosen ? 0.0024 : 0.0018));
    ctx.strokeStyle = `rgba(176, 208, 255, ${chosen ? 1 : 0.85})`;
    ctx.stroke();
    ctx.shadowBlur = 0;
    // The arrow says it opens.
    ctx.fillStyle = PAGE.accent;
    ctx.font = font(700, u(card.h * 0.42));
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText('›', u(card.x + card.w - 0.012), u(card.y + card.h / 2));
    ctx.textAlign = 'left';
  }
}

// The chip that says what is lit, in words.
function skillChipWords(sel) {
  if (!sel) {
    return { kicker: 'SKILLS AND PROJECTS', line: 'Point at a skill to see where I used it, or at a project to see its skills.' };
  }
  if (sel.type === 'skill') {
    const skill = skillById(sel.id);
    return { kicker: `${skill.name.toUpperCase()}  ·  ${plural(skill.projects.length, 'project').toUpperCase()}`, line: skill.line };
  }
  const skills = skillsOf(sel.id);
  return {
    kicker: `${projectLabel(sel.id).toUpperCase()}  ·  ${plural(skills.length, 'skill').toUpperCase()}`,
    line: `${PROJECT_KINDS[sel.id] ?? 'A project'}. Skills: ${listWords(skills.map(skill => skill.name))}.`,
  };
}

function drawSkillChip(ctx, w, h, unit, geo, sel) {
  const { type } = geo;
  const u = v => v * unit;
  roundedRect(ctx, 2, 2, w - 4, h - 4, u(0.016));
  ctx.fillStyle = 'rgba(12, 18, 32, 0.93)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(143, 180, 255, 0.5)';
  ctx.stroke();
  const { kicker, line } = skillChipWords(sel);
  const pad = u(0.018);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PAGE.accent;
  fitText(ctx, kicker, pad, Math.min(h * 0.27, pad + u(type.kicker) * 0.9), u(type.kicker), 800, w - pad * 2, 'left', u(type.kicker) * 0.12);
  // The line: as many lines as the chip holds, shrunk until it fits.
  const top = Math.min(h * 0.27, pad + u(type.kicker) * 0.9) + u(type.kicker) * 1.1;
  let px = u(type.line);
  let lines;
  for (;;) {
    ctx.font = font(500, px);
    lines = wrapText(ctx, line, w - pad * 2);
    if (lines.length * px * 1.38 <= h - top - pad * 0.6 || px < u(type.line) * 0.6) break;
    px *= 0.94;
  }
  ctx.fillStyle = 'rgba(236, 242, 255, 0.88)';
  ctx.textAlign = 'left';
  lines.forEach((text, i) => ctx.fillText(text, pad, top + px * 0.69 + i * px * 1.38));
}

// ---- Contact panel (contact-data.js) --------------------------------------------------------------

// Both layouts share one pair of card textures. Button positions are relative
// to the card face, so the artwork, focus targets and glow move together.
const CARD_ASPECT = 1.32;

function cardAction(index, w, h) {
  return { x: w * (0.04 + index * 0.23), y: h * 0.548, w: w * 0.23, h: h * 0.31 };
}

function contactGeometry(panelLayout) {
  const wide = panelLayout.width > 1;
  const card = wide
    ? { x: 0.067, y: 0.251, w: 0.644, h: 0.644 / CARD_ASPECT }
    : { x: 0.095, y: 0.165, w: 0.73, h: 0.73 / CARD_ASPECT };
  const tiles = CONTACT.tiles.map((_, i) => cardAction(i, card.w, card.h));
  if (wide) {
    return {
      card, tiles, s: 1,
      message: { x: 0.797, y: 0.207, w: 0.634, h: 0.284 },
      reply: { x: 0.797, y: 0.509, w: 0.634, h: 0.117 },
      send: { x: 0.797, y: 0.657, w: 0.143, h: 0.061 },
      status: { x: 0.797, y: 0.755, w: 0.595, h: 0.05 },
    };
  }
  return {
    card, tiles, s: 1.44,
    message: { x: 0.06, y: 0.747, w: 0.8, h: 0.231 },
    reply: { x: 0.06, y: 0.995, w: 0.535, h: 0.14 },
    send: { x: 0.06, y: 1.16, w: 0.21, h: 0.082 },
    status: { x: 0.06, y: 1.26, w: 0.63, h: 0.052 },
  };
}

const GITHUB_MARK = new Path2D('M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z');

function drawContactPage(ctx, geo, unit) {
  if (geo.s === 1) {
    ctx.fillStyle = 'rgba(196, 216, 255, .28)';
    ctx.fillRect(0.757 * unit, 0.212 * unit, 2, 0.538 * unit);
  }
  const { x, y, w, h } = geo.send;
  ctx.save();
  ctx.scale(unit, unit);
  roundedRect(ctx, x, y, w, h, 0.014);
  const blue = ctx.createLinearGradient(0, y, 0, y + h);
  blue.addColorStop(0, '#a5c1ff');
  blue.addColorStop(1, '#80a2fb');
  ctx.fillStyle = blue;
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#0c162c';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = font(700, 0.024 * geo.s * unit);
  centeredText(ctx, 'Send', (x + w / 2) * unit, (y + h / 2) * unit);
}

const COPY_MARK = new Path2D('M5 5H15V15H5Z M3 11H1V1H11V3');
const RESUME_MARK = new Path2D('M3 1H10L14 5V15H3Z M10 1V5H14 M6 8H11 M6 11H11');

function drawCardActions(ctx, w, h) {
  CONTACT.tiles.forEach((tile, i) => {
    const box = cardAction(i, w, h);
    const cx = box.x + box.w / 2;
    const cy = box.y + 0.102 * h;
    const side = h * 0.178;
    roundedRect(ctx, cx - side / 2, cy - side / 2, side, side, side * 0.25);
    ctx.fillStyle = 'rgba(122, 165, 255, .17)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(171, 205, 255, .66)';
    ctx.stroke();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(side / 32, side / 32);
    ctx.translate(-8, -8);
    ctx.fillStyle = ctx.strokeStyle = '#e4eeff';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 1.35;
    if (tile.badge === 'github') ctx.fill(GITHUB_MARK);
    else if (tile.copy) ctx.stroke(COPY_MARK);
    else if (tile.panel) ctx.stroke(RESUME_MARK);
    else {
      ctx.font = font(800, 17);
      ctx.textAlign = 'center';
      ctx.fillText('in', 8, 14);
    }
    ctx.restore();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = font(500, h * 0.043);
    ctx.fillText(tile.label, cx, box.y + h * 0.262);
  });
}

// Splits text into lines that fit `maxWidth`, keeping each line's start index (for the caret).
function wrapWithIndex(ctx, text, maxWidth) {
  const lines = [];
  let start = 0;
  for (const paragraph of text.split('\n')) {
    let line = '';
    let lineStart = start;
    for (const match of paragraph.matchAll(/\S+\s*|\s+/g)) {
      const next = line + match[0];
      if (line && ctx.measureText(next.trimEnd()).width > maxWidth) {
        lines.push({ text: line, start: lineStart });
        lineStart = start + match.index;
        line = match[0];
      } else {
        line = next;
      }
    }
    lines.push({ text: line, start: lineStart });
    start += paragraph.length + 1;
  }
  return lines;
}

const FIELD_LABEL_HEIGHT = 0.022 * 1.66;
// A text field: its box, a small label, the text (or a faint hint) and, while focused, a caret.
function drawContactField(ctx, w, h, unit, field) {
  const s = field.s;
  const inset = 3;
  const radius = 0.016 * unit;
  ctx.save();
  if (field.focused) {
    ctx.shadowColor = 'rgba(120, 175, 255, 0.7)';
    ctx.shadowBlur = 0.012 * unit;
  }
  const labelPx = 0.022 * s * unit;
  const fieldY = FIELD_LABEL_HEIGHT * s * unit;
  roundedRect(ctx, inset, fieldY, w - inset * 2, h - fieldY - inset, radius);
  ctx.fillStyle = 'rgba(15, 25, 47, 0.74)';
  ctx.fill();
  ctx.restore();
  roundedRect(ctx, inset, fieldY, w - inset * 2, h - fieldY - inset, radius);
  ctx.lineWidth = field.focused ? 3 : 2;
  ctx.strokeStyle = field.focused ? '#bfd6ff' : 'rgba(184, 209, 255, 0.55)';
  ctx.stroke();

  const padX = 0.022 * unit;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = font(700, labelPx);
  ctx.fillStyle = '#f7faff';
  const labelY = labelPx * 0.64;
  ctx.fillText(field.label, inset, labelY);
  if (field.hint) {
    ctx.font = font(500, labelPx * 0.68);
    ctx.fillStyle = '#c0cde3';
    ctx.textAlign = 'right';
    ctx.fillText(field.hint, w - padX, labelY);
    ctx.textAlign = 'left';
  }

  const px = (field.multiline ? 0.026 : 0.023) * s * unit;
  ctx.font = font(500, px);
  const lineHeight = px * 1.32;
  const top = field.multiline ? fieldY + lineHeight : (fieldY + h) / 2;
  const maxWidth = w - padX * 2;
  const caretAt = (x, y) => {
    if (!field.caretOn) return;
    ctx.save();
    ctx.shadowColor = PAGE.accent;
    ctx.shadowBlur = px * 0.5;
    ctx.fillStyle = PAGE.accent;
    ctx.fillRect(x + 1, y - px * 0.58, Math.max(2, px * 0.08), px * 1.16);
    ctx.restore();
  };
  if (!field.text) {
    ctx.fillStyle = '#c5d1e7';
    fitFont(ctx, field.placeholder, 500, px, maxWidth); // a long hint shrinks rather than running out
    ctx.fillText(field.placeholder, padX, top);
    caretAt(padX - 2, top);
    return null;
  }
  ctx.fillStyle = '#ffffff';
  if (!field.multiline) {
    // One line: if it is too long, slide it left so the caret stays in view.
    const caret = field.caret < 0 ? field.text.length : field.caret;
    const caretX = ctx.measureText(field.text.slice(0, caret)).width;
    const shift = Math.max(0, caretX - maxWidth + px * 0.3);
    ctx.save();
    ctx.beginPath();
    ctx.rect(padX - 2, 0, maxWidth + 4, h);
    ctx.clip();
    ctx.fillText(field.text, padX - shift, top);
    caretAt(padX - shift + caretX, top);
    ctx.restore();
    return { font: ctx.font, text: field.text, lines: [{ text: field.text, start: 0 }], first: 0, fits: 1, top, lineHeight: h, x: padX - shift };
  }
  const lines = wrapWithIndex(ctx, field.text, maxWidth);
  const fits = Math.max(1, Math.floor((h - top + lineHeight * 0.5 - padX * 0.6) / lineHeight));
  const caret = field.caret < 0 ? field.text.length : field.caret;
  let caretLine = lines.length - 1;
  while (caretLine > 0 && lines[caretLine].start > caret) caretLine -= 1;
  const first = Math.max(0, Math.min(lines.length - fits, caretLine - fits + 1));
  lines.slice(first, first + fits).forEach((line, i) => {
    const y = top + i * lineHeight;
    ctx.fillText(line.text, padX, y);
    if (first + i === caretLine) caretAt(padX + ctx.measureText(field.text.slice(line.start, caret)).width, y);
  });
  return { font: ctx.font, text: field.text, lines, first, fits, top, lineHeight, x: padX };
}

// Where in a field's text a click at (x, y) canvas pixels lands: the nearest gap between letters on the
// line under it, using the layout the field was last painted with.
function caretAtPoint(ctx, layout, x, y) {
  if (!layout) return 0;
  ctx.font = layout.font;
  const last = Math.min(layout.lines.length, layout.first + layout.fits) - 1;
  const row = Math.floor((y - (layout.top - layout.lineHeight / 2)) / layout.lineHeight);
  const line = layout.lines[MathUtils.clamp(layout.first + row, layout.first, last)];
  let best = 0;
  let distance = Infinity;
  for (let k = 0; k <= line.text.length; k++) {
    const gap = Math.abs(layout.x + ctx.measureText(line.text.slice(0, k)).width - x);
    if (gap < distance) {
      distance = gap;
      best = k;
    }
  }
  return Math.min(layout.text.length, line.start + best);
}

// The status line under the message row: a dot in the tone's colour and the words.
const STATUS_TONES = { ok: '#6ee7a8', info: '#8fb4ff', warn: '#ffd27a', error: '#ff8a9a' };
function drawContactStatus(ctx, w, h, unit, status, s) {
  if (!status?.text) return;
  const base = 0.016 * s * unit;
  const dot = base * 0.36;
  const padX = base * 0.9;
  // A long line (an error with my address in it) gets smaller type rather than running out of the box.
  const px = fitFont(ctx, status.text, 600, base, w - 4 - padX * 2 - dot * 2 - base * 0.6);
  const textW = ctx.measureText(status.text).width;
  const boxW = Math.min(w - 4, padX * 2 + dot * 2 + px * 0.6 + textW);
  roundedRect(ctx, 2, 2, boxW, h - 4, (h - 4) / 2);
  ctx.fillStyle = 'rgba(10, 16, 34, 0.92)';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(143, 180, 255, 0.35)';
  ctx.stroke();
  const tone = STATUS_TONES[status.tone] ?? STATUS_TONES.info;
  ctx.beginPath();
  ctx.arc(2 + padX + dot, h / 2, dot, 0, Math.PI * 2);
  ctx.fillStyle = tone;
  ctx.fill();
  ctx.fillStyle = 'rgba(236, 242, 255, 0.95)';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText(status.text, 2 + padX + dot * 2 + px * 0.6, h / 2);
}

// The card's two faces, painted with transparent rounded corners (no alpha map, so they can be kept).
function cardBase(ctx, w, h, from, to) {
  const r = h * 0.07;
  roundedRect(ctx, 2, 2, w - 4, h - 4, r);
  ctx.save();
  ctx.clip();
  const body = ctx.createLinearGradient(0, 0, w, h);
  body.addColorStop(0, from);
  body.addColorStop(1, to);
  ctx.fillStyle = body;
  ctx.fillRect(0, 0, w, h);
  const light = ctx.createRadialGradient(w * 0.27, 0, 0, w * 0.27, 0, h * 0.78);
  light.addColorStop(0, 'rgba(148, 187, 255, .22)');
  light.addColorStop(1, 'rgba(39, 78, 150, 0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);
  // A soft diagonal shine.
  const shine = ctx.createLinearGradient(w * 0.15, 0, w * 0.55, h);
  shine.addColorStop(0, 'rgba(255, 255, 255, 0)');
  shine.addColorStop(0.5, 'rgba(255, 255, 255, 0.10)');
  shine.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = shine;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  roundedRect(ctx, 2, 2, w - 4, h - 4, r);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(143, 180, 255, 0.65)';
  ctx.stroke();
}

function fitFont(ctx, text, weight, px, maxWidth) {
  ctx.font = font(weight, px);
  while (px > 8 && ctx.measureText(text).width > maxWidth) ctx.font = font(weight, (px -= 1));
  return px;
}

// The front carries all four contact actions. Both faces rotate around the same pivot.
function drawCardFront(ctx, w, h, face) {
  cardBase(ctx, w, h, '#233e70', '#0e2042');
  const edge = ctx.createLinearGradient(0, 0, w, h);
  edge.addColorStop(0, '#eff7ff');
  edge.addColorStop(0.35, '#8eb9ff');
  edge.addColorStop(0.7, '#557bb6');
  edge.addColorStop(1, '#c9dfff');
  roundedRect(ctx, 4, 4, w - 8, h - 8, h * 0.07);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 2;
  ctx.stroke();
  // Specular highlights on the polished edge of the glass.
  for (const [x, y] of [[0.26, 0], [0, 0.42], [0.31, 1], [0.97, 0.94]]) {
    const glint = ctx.createRadialGradient(w * x, h * y, 0, w * x, h * y, h * 0.25);
    glint.addColorStop(0, '#ffffff');
    glint.addColorStop(0.38, '#93bdff');
    glint.addColorStop(1, 'rgba(92, 148, 255, 0)');
    ctx.save();
    ctx.shadowBlur = h * 0.025;
    ctx.shadowColor = '#70a2ff';
    ctx.strokeStyle = glint;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.stroke();
    ctx.restore();
  }
  const cx = w * 0.788;
  const cy = h * 0.284;
  const r = h * 0.183;
  ctx.save();
  ctx.shadowColor = 'rgba(143, 180, 255, 0.6)';
  ctx.shadowBlur = h * 0.05;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#1b2a52';
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  if (face) {
    ctx.drawImage(face, cx - r, cy - r, r * 2, r * 2);
  } else {
    const disc = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    disc.addColorStop(0, '#3a5cb0');
    disc.addColorStop(1, '#1a2748');
    ctx.fillStyle = disc;
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(800, r * 0.72);
    spacedText(ctx, 'JF', cx, cy + r * 0.03, r * 0.04, 'center');
  }
  ctx.restore();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = h * 0.009;
  ctx.strokeStyle = 'rgba(143, 180, 255, 0.95)';
  ctx.stroke();

  const left = w * 0.095;
  const textW = cx - r - left - h * 0.08;
  const [first, ...rest] = CONTACT.name.split(' ');
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff';
  fitFont(ctx, rest.join(' ') || first, 800, h * 0.115, textW);
  ctx.fillText(first, left, h * 0.216);
  ctx.fillText(rest.join(' '), left, h * 0.342);
  ctx.fillStyle = '#e3ebff';
  fitFont(ctx, CONTACT.role, 500, h * 0.059, textW);
  ctx.fillText(CONTACT.role, left, h * 0.45);
  drawCardActions(ctx, w, h);
  ctx.font = font(700, h * 0.04);
  ctx.fillStyle = '#d6e5ff';
  ctx.textAlign = 'right';
  ctx.fillText('↻  flip', w - h * 0.07, h * 0.943);
}

// Back: the QR code on white, and what it opens.
function drawCardBack(ctx, w, h, qr) {
  cardBase(ctx, w, h, '#1d2a4a', '#0d1426');
  const size = h * 0.615;
  const x = (w - size) / 2;
  const y = h * 0.07;
  roundedRect(ctx, x, y, size, size, h * 0.04);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  if (qr) {
    ctx.imageSmoothingEnabled = false;
    const inset = size * 0.04;
    ctx.drawImage(qr, x + inset, y + inset, size - inset * 2, size - inset * 2);
    ctx.imageSmoothingEnabled = true;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffffff';
  ctx.font = font(700, h * 0.06);
  ctx.fillText(CONTACT.qr.label, w / 2, h * 0.772);
  ctx.fillStyle = 'rgba(205, 214, 232, 0.8)';
  ctx.font = font(500, h * 0.045);
  ctx.fillText(CONTACT.qr.text, w / 2, h * 0.846);
  ctx.font = font(800, h * 0.042);
  ctx.fillStyle = PAGE.accent;
  ctx.textAlign = 'right';
  ctx.fillText('↻  flip back', w - h * 0.07, h * 0.945);
}

function revealMaterial(map, uniforms) {
  const material = new MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  material.onBeforeCompile = shader => {
    shader.uniforms.uReveal = uniforms.reveal;
    shader.uniforms.uAxis = uniforms.axis;
    shader.fragmentShader = `uniform float uReveal;\nuniform float uAxis;\n${shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      float revealAt = uAxis < 0.5 ? vMapUv.x : uAxis < 1.5 ? 1.0 - vMapUv.y : 1.0 - vMapUv.x;
      diffuseColor.a *= 1.0 - smoothstep(uReveal - 0.018, uReveal, revealAt);`,
    )}`;
  };
  material.customProgramCacheKey = () => 'timeline-reveal';
  return material;
}

// Supersample text in the source canvas. Sampling a second, smaller mip level
// softened fine strokes and rebuilding mipmaps stalled every animated text update.
function textTexture(texture) {
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  texture.anisotropy = 1;
  return texture;
}

function panelResolution() {
  const pixels = Math.min(innerWidth, innerHeight * 1.65) * Math.min(devicePixelRatio, 2);
  return MathUtils.clamp(Math.ceil(pixels * 1.75 / 128) * 128, 1920, 3072);
}

function makePageTexture(boxWidth, boxHeight, draw, width = panelResolution()) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = Math.round((width * boxHeight) / boxWidth);
  const context = canvas.getContext('2d');
  const texture = textTexture(new CanvasTexture(canvas));
  texture.colorSpace = SRGBColorSpace;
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
  return listProjectIds(listId).map(id => ({ id, label: PROJECT_DETAILS[id].card.label, kind: 'preview' }));
}

// ---- Scene ----------------------------------------------------------------------------------------

// The same prefiltered RoomEnvironment as before, generated once with three.js.
// Recomputing the reflections on every load tied up WebGL during the portrait.
async function controllerLighting() {
  const response = await fetch('/models/controller-room.bin');
  if (!response.ok) throw new Error('Missing controller lighting');
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'));
  const pixels = new Uint16Array(await new Response(stream).arrayBuffer());
  if (pixels.length !== 768 * 1024 * 4) throw new Error('Invalid controller lighting');
  const map = new DataTexture(pixels, 768, 1024);
  map.type = HalfFloatType;
  map.mapping = CubeUVReflectionMapping;
  map.colorSpace = LinearSRGBColorSpace;
  map.minFilter = map.magFilter = LinearFilter;
  map.needsUpdate = true;
  return map;
}

export async function createVRScene({ view, image, menu, onLost }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'vr-stage';
  canvas.setAttribute('aria-hidden', 'true');
  canvas.hidden = true;
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
  if (!context) throw new Error('WebGL unavailable');
  const renderer = new WebGLRenderer({ canvas, context, alpha: true });
  renderer.autoClear = false;
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);

  const lighting = controllerLighting().catch(() => null);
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
  // Experience: the timeline (experience-data.js). It opens with the same zoom as Projects.
  CONTENT.about = { title: ZOOM_PANELS.about.title, subtitle: '', back: true, timeline: true, items: [] };
  // Resume: the sheet itself, large and scrolling, with its buttons beside it (resume-data.js).
  CONTENT.resume = { title: ZOOM_PANELS.resume.title, subtitle: '', back: true, sheet: RESUME_SHEET, items: [] };
  // Skills: my skills and my projects, joined by threads (skills-data.js).
  CONTENT.skills = { title: ZOOM_PANELS.skills.title, subtitle: '', back: true, skills: true, items: [] };
  // Contact: a message to send, the business card and the four ways to reach me (contact-data.js).
  CONTENT.contact = { title: ZOOM_PANELS.contact.title, subtitle: '', back: true, contact: CONTACT, items: [] };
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
  // The logos are small; have them ready so the first timeline shows them, not their fallbacks.
  await Promise.all(EXPERIENCE.filter(entry => entry.logo?.image).map(entry => loadImage(entry.logo.image).promise));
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
  let pageBoxes = { links: [], media: null };
  let pageFrame = null; // maps page-canvas pixels to panel units: { unit, left, top }
  let pagePaint = null;
  const isProject = id => Boolean(CONTENT[id]?.pages);
  const isList = id => Boolean(CONTENT[id]?.list);
  const isTimeline = id => Boolean(CONTENT[id]?.timeline);
  const isSheet = id => Boolean(CONTENT[id]?.sheet);
  const isSkills = id => Boolean(CONTENT[id]?.skills);
  const isContact = id => Boolean(CONTENT[id]?.contact);
  // The resume sheet's scroll: 0 = top, 1 = bottom; `sheetTarget` is where the wheel sent it.
  let sheetScroll = 0;
  let sheetTarget = 0;
  let sheet = null; // its meshes while built
  // Pressing on the sheet and dragging scrolls it, like grabbing the page with the controller:
  // { id, hitY, start, y, moved } while the mouse button is down (touch keeps its own in `touch.grab`).
  let sheetDrag = null;
  // A project opened from the Experience timeline returns there; otherwise to its list.
  let returnTo = null;
  const backTarget = () => returnTo ?? CONTENT[contentId].parent;
  // The timeline's state: which entry's card shows, and how far the line has drawn itself (-0.04 .. 1.16
  // of its length, so the first label and the NOW label are fully hidden / shown at the ends).
  const REVEAL_END = 1.16;
  let entryId = EXPERIENCE_DEFAULT;
  let reveal = REVEAL_END;
  let cardFade = 1;
  let dwellItem = null;
  let dwell = 0;
  let tl = null; // the timeline's meshes and painters while it is built
  // Skills: what is lit ({ type: 'skill' | 'work', id } or null), how far the threads have drawn in (0..1),
  // and the panel's layers while it is built.
  let skillSel = null;
  let skillReveal = 1;
  let skillHold = false; // no choosing by pointing until the pointer moves (just back from a project)
  let sk = null;
  // Contact: the card's flip (0 front .. 1 back, eased toward `cardFlipped`), how far it has risen in, how
  // much of the opener has typed itself, the status line, and the panel's meshes while built. The two
  // fields are real (visually hidden) form fields made once, so what the visitor typed survives rebuilds.
  let cardFlipped = false;
  let cardFlip = 0;
  let cardRise = 1;
  let typed = CONTACT.opener.length;
  let contactStatus = null; // { text, tone, time, hold }
  let sending = false;
  let ct = null;
  const messageField = document.createElement('textarea');
  messageField.value = CONTACT.opener;
  messageField.maxLength = 1000;
  messageField.rows = 3;
  messageField.setAttribute('aria-label', 'Your message to Jayesh');
  const replyField = document.createElement('input');
  replyField.type = 'text';
  replyField.maxLength = 200;
  replyField.autocomplete = 'email';
  replyField.setAttribute('aria-label', `${CONTACT.replyHint}, so Jayesh can write back`);
  messageField.className = replyField.className = 'vr-field';
  // Ctrl (or Cmd) + Enter sends from the message; Enter sends from the reply-to line.
  messageField.addEventListener('keydown', event => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      sendMessage();
    }
  });
  replyField.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      sendMessage();
    }
  });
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

  // ---- Contact: sending, copying, the fields' look -------------------------------------------------

  // The line under the message row (and the same words for screen readers). `hold` is how long it stays.
  function setStatus(text, tone = 'info', hold = 4) {
    contactStatus = { text, tone, time, hold };
    pageStatus.textContent = text;
    if (isContact(contentId) && !pageStatus.isConnected) menu.append(pageStatus);
  }

  // Focuses a field. Pointing and clicking puts the caret where the click landed in the painted text (the
  // real field is hidden, so the browser cannot); from the keyboard it goes to the end.
  function focusField(field, pointed = false) {
    typed = CONTACT.opener.length; // clicking in ends the typing-in
    const freshGreeting = field === messageField && field.value === CONTACT.opener && document.activeElement !== field;
    field.focus({ preventScroll: true });
    let at = field.value.length;
    const made = ct && (field === messageField ? ct.textures.message : ct.textures.reply);
    const box = ct && (field === messageField ? ct.geo.message : ct.geo.reply);
    if (pointed && !freshGreeting && made?.layout) {
      const canvas = made.texture.image;
      const unit = canvas.width / box.w;
      const corner = fromCorner(box.x, box.y);
      at = caretAtPoint(canvas.getContext('2d'), made.layout, (hit.x - corner.x) * unit, (corner.y - hit.y) * unit);
    }
    field.setSelectionRange(at, at);
  }

  async function sendMessage() {
    if (sending) return;
    const message = messageField.value.trim();
    const reply = replyField.value.trim();
    // Just the greeting (or almost nothing) is not a message; a rewritten short one is fine.
    if (message.length < 8 || (message.startsWith(CONTACT.opener.trim()) && message.length < CONTACT.opener.trim().length + 4)) {
      setStatus('Add a few words after the greeting first.', 'warn', 5);
      focusField(messageField);
      return;
    }
    if (reply.length < 3) {
      setStatus('Add your email, LinkedIn or phone number so I can write back.', 'warn', 5);
      focusField(replyField);
      return;
    }
    sending = true;
    setStatus('Sending…', 'info', Infinity);
    const result = await sendContact({ message, reply });
    sending = false;
    if (result.ok) {
      messageField.value = CONTACT.opener;
      setStatus("Sent. Thanks, I'll get back to you soon.", 'ok', 6);
      return;
    }
    const why = {
      'not-set-up': `Messages aren't switched on yet. Please email me at ${CONTACT.email}.`,
      'slow-down': 'That was a lot of messages. Please try again in a minute.',
    }[result.error] ?? `It didn't go through. Please email me at ${CONTACT.email}.`;
    setStatus(why, 'error', 9);
  }

  function copyEmail() {
    const copied = () => setStatus(`Copied: ${CONTACT.email}`, 'ok', 4);
    const shown = () => setStatus(`My email: ${CONTACT.email}`, 'info', 8);
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(CONTACT.email).then(copied, shown);
    else shown();
  }

  // What a field's texture should show right now. The opener types itself in until the visitor clicks in.
  function contactFieldState(field) {
    const focused = document.activeElement === field;
    const isMessage = field === messageField;
    const typing = isMessage && !focused && typed < CONTACT.opener.length;
    const text = typing ? CONTACT.opener.slice(0, Math.floor(typed)) : field.value;
    // The message's caret blinks at its end even before it is clicked: an invitation to carry on.
    const blinking = focused || (isMessage && field.value === CONTACT.opener);
    return {
      s: ct.geo.s,
      label: isMessage ? 'Message' : CONTACT.replyLabel,
      hint: isMessage && ct.geo.s === 1 ? 'Ctrl + Enter sends' : '',
      placeholder: isMessage ? 'Write your message' : CONTACT.replyHint,
      text,
      multiline: isMessage,
      focused,
      caret: focused ? field.selectionStart ?? -1 : -1,
      caretOn: typing || (blinking && Math.floor(time * 2.2) % 2 === 0),
    };
  }

  function syncContactFields() {
    if (!ct) return;
    ct.textures.message.show(contactFieldState(messageField));
    ct.textures.reply.show(contactFieldState(replyField));
    ct.textures.status.show(contactStatus);
  }

  // Swap what the panel offers, keeping the real (visually hidden) buttons in step for keyboards.
  function applyContent(id, { fade = false } = {}) {
    // Coming from the menu, a list starts on its first page; coming back from a project, it stays put.
    if (isList(id) && !isProject(contentId)) listPage = 0;
    if (isList(id)) listPage = Math.min(listPage, listPageCount(id) - 1);
    // Opening the timeline from the menu draws it afresh on its newest entry; coming back from a
    // project it stays as it was.
    if (isTimeline(id) && !isProject(contentId)) {
      entryId = EXPERIENCE_DEFAULT;
      reveal = reducedMotion.matches ? REVEAL_END : -0.04;
      cardFade = 1;
    }
    if (isSkills(id) && !isProject(contentId)) {
      skillSel = null;
      skillReveal = reducedMotion.matches ? 1 : 0;
    }
    if (isContact(id) && !isContact(contentId)) {
      // Opening Contact: the card rises in face up, and an untouched opener types itself again.
      cardFlipped = false;
      cardFlip = 0;
      cardRise = reducedMotion.matches ? 1 : 0;
      if (messageField.value === CONTACT.opener && !reducedMotion.matches) typed = 0;
    }
    sheetDrag = null;
    // A project (or the resume opened from Contact) remembers the panel it came from.
    if (!isProject(id) && !(isSheet(id) && returnTo)) returnTo = null;
    if (isSheet(id) && !isSheet(contentId)) {
      sheetScroll = 0;
      sheetTarget = 0;
    }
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
  function listControls(paged = true) {
    return [
      ...(paged ? [{ id: 'prev', label: 'Previous page of projects', kind: 'arrow' }, { id: 'next', label: 'Next page of projects', kind: 'arrow' }] : []),
      { id: 'back', label: '‹  Back', kind: 'back' },
    ];
  }

  function makeItems() {
    const content = CONTENT[contentId];
    let defs;
    if (content.sheet) {
      defs = [
        ...content.sheet.links.map((link, i) => ({
          id: `link-${i}`,
          label: `${link.label}: ${link.text} (${link.download ? 'downloads the file' : 'opens in a new tab'})`,
          kind: 'link',
          url: link.url,
          download: link.download,
        })),
        { id: 'back', label: returnTo ? `‹  ${ZOOM_PANELS[returnTo].label}` : '‹  Back', kind: 'back' },
      ];
    } else if (content.pages) {
      const links = (content.pages[pageIndex].links ?? []).map((link, i) => ({
        id: `link-${i}`,
        label: `${link.label}: ${link.text} (${link.download ? 'downloads the file' : 'opens in a new tab'})`,
        kind: 'link',
        url: link.url,
        download: link.download,
      }));
      defs = [
        ...links,
        { id: 'prev', label: 'Previous page', kind: 'arrow' },
        { id: 'next', label: 'Next page', kind: 'arrow' },
        { id: 'back', label: backTarget() ? `‹  ${ZOOM_PANELS[backTarget()].label}` : '‹  Back', kind: 'back' },
      ];
    } else if (content.timeline) {
      // A button per logo (oldest first), a fixed set of project-button slots for the chosen card, Back.
      const slots = Math.max(0, ...EXPERIENCE.map(entry => entry.card.projects?.length ?? 0));
      defs = [
        ...EXPERIENCE.map(entry => ({
          id: `node-${entry.id}`,
          label: `${entry.card.title.includes(entry.name) ? '' : `${entry.name}: `}${entry.card.title}, ${entry.years}`,
          kind: 'node',
          entry: entry.id,
          t: entry.t,
          logo: entry.logo,
        })),
        ...Array.from({ length: slots }, (_, slot) => ({ id: `goto-${slot}`, label: '', kind: 'goto', slot })),
        { id: 'back', label: '‹  Back', kind: 'back' },
      ];
    } else if (content.skills) {
      // A button per skill row, one per project card, then Back.
      defs = [
        ...SKILLS.map(skill => ({ id: `skill-${skill.id}`, label: `${skill.name}: used in ${plural(skill.projects.length, 'project')}`, kind: 'skill', skill: skill.id })),
        ...PROJECT_ORDER.map(id => ({ id: `work-${id}`, label: `${projectLabel(id)}, ${PROJECT_KINDS[id] ?? 'project'}: open it`, kind: 'work', target: id })),
        { id: 'back', label: '‹  Back', kind: 'back' },
      ];
    } else if (content.contact) {
      // The two fields (real form fields), Send, the card, the four buttons, Back.
      defs = [
        { id: 'field-message', label: 'Your message', kind: 'field', element: messageField },
        { id: 'field-reply', label: CONTACT.replyHint, kind: 'field', element: replyField },
        { id: 'send', label: 'Send the message', kind: 'send' },
        { id: 'card', label: `Business card: flip it to show a QR code for ${CONTACT.qr.text}`, kind: 'card' },
        ...CONTACT.tiles.map((tile, i) => ({
          id: `tile-${i}`,
          label: tile.copy ? `Email: copy ${CONTACT.email}` : tile.panel ? `${tile.label}: ${tile.text}` : `${tile.label}: ${tile.text} (opens in a new tab)`,
          kind: 'tile',
          index: i,
          url: tile.url,
          copy: Boolean(tile.copy),
          panel: tile.panel,
        })),
        { id: 'back', label: '‹  Back', kind: 'back' },
      ];
    } else if (content.list) {
      // One page of cards, then prev / next when there is more than one page.
      const start = pageIndex * CARDS_PER_PAGE;
      defs = [
        ...content.items.slice(start, start + CARDS_PER_PAGE),
        ...listControls(listPageCount(contentId) > 1),
      ];
    } else {
      defs = content.back ? [...content.items, { id: 'back', label: '‹  Back', kind: 'back' }] : content.items;
    }
    items = defs.map(def => {
      // Contact's fields are its own form fields; everything else is a button.
      const button = def.element ?? document.createElement('button');
      if (!def.element) {
        button.type = 'button';
        button.textContent = def.kind === 'back'
          ? (content.pages && backTarget() ? `Back to ${ZOOM_PANELS[backTarget()].label.toLowerCase()}` : 'Back')
          : def.label;
      }
      button.dataset.id = def.id;
      return { ...def, page: Boolean(content.pages || content.timeline || content.sheet || content.skills || content.contact), button, hover: 0, press: 0, pop: 1, disabled: false };
    });
    menu.replaceChildren(...items.map(item => item.button));
    syncPageState();
    if (content.sheet) {
      pageStatus.textContent = `${content.title}. ${content.sheet.heading}. ${content.sheet.lead} Use Up and Down to scroll.`;
      menu.append(pageStatus);
    }
    if (content.contact) {
      pageStatus.textContent = `${content.title}. Write me a message and press Send, or reach me on LinkedIn, GitHub, by email at ${CONTACT.email}, or through my resume.`;
      menu.append(pageStatus);
    }
    if (content.timeline) syncEntry();
    if (content.skills) syncSkills();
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
  scene.environment = await lighting;
  if (!scene.environment) {
    const fill = new DirectionalLight(0xc6dcff, 1.6);
    fill.position.set(2, -1, 2);
    scene.add(fill);
  }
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
  let panelShift = 0;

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
        if (!material.map?.userData.keep) material.map?.dispose();
        material.alphaMap?.dispose();
        material.dispose();
      }
    }
    panelParts = [];
    pageMesh = null;
    mediaMesh = null;
    pageFrame = null;
    pagePaint = null;
    tl = null;
    sk = null;
    sheet = null;
    ct?.tilt.parent?.remove(ct.tilt); // its faces went with panelParts
    ct = null;
    buttonRects.length = 0;
  }

  // ---- Experience timeline: building it, choosing an entry, its card and photos --------------------

  // One button's two meshes (idle and lit), as buildPanel makes them.
  function itemMesh(item, hovered, order, width, height) {
    const textureWidth = item.kind === 'node' ? 256 : 320;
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
  }

  function dropMesh(mesh) {
    if (!mesh) return;
    mesh.parent?.remove(mesh);
    const index = panelParts.indexOf(mesh);
    if (index >= 0) panelParts.splice(index, 1);
    mesh.geometry.dispose();
    mesh.material.map?.dispose();
    mesh.material.dispose();
  }

  // Panel-local position of a point given in panel units from the top left corner.
  const fromCorner = (x, y) => ({ x: -layout.width / 2 + x, y: layout.height / 2 - y });

  // ---- Prepared textures ----------------------------------------------------------------------
  //
  // The panel swaps its content part-way through the zoom, when the motion is fastest. Painting a
  // 2048-wide canvas, uploading a big image or compiling a shader there stalls a frame or more. So the
  // heavy, unchanging textures of the timeline and the resume are made once (and uploaded while the menu
  // is idle, see warmUp), kept across panel builds, and only reused at the swap.
  const kept = new Map();
  const cardScales = new Map();
  function keep(key, make) {
    let entry = kept.get(key);
    if (!entry) {
      entry = make();
      entry.texture.userData.keep = true;
      kept.set(key, entry);
    }
    return entry;
  }

  function panelBackground(id, name, index = 0) {
    const shape = LAYOUTS[name];
    const content = CONTENT[id];
    const width = id === 'menu' ? 1536 : panelResolution();
    const draw = () => ({ texture: textTexture(makeTexture(width, width * shape.height / shape.width, (ctx, w, h) => {
      drawPanel(ctx, w, h, shape, content);
      const group = id === 'projects' && PROJECT_GROUPS[index];
      if (group && shape.width > 1) {
        ctx.fillStyle = '#c6daff';
        fitText(ctx, group.title, w / 2, h * 0.081, w * 0.016, 600, w * 0.38, 'center');
      }
      if (content.list && listPageCount(id) > 1) drawListFooter(ctx, w, h, shape, index, listPageCount(id));
    })) });
    if (content.pages) return draw().texture;
    return keep(`panel:${name}:${id}:${index}`, draw).texture;
  }

  // Reuse both states of the menu and gallery controls, including their GPU uploads.
  function controlTexture(name, item, hovered, width, height) {
    const key = [name, item.id, item.label, item.disabled, hovered, width, height].join(':');
    return keep(key, () => ({
      texture: textTexture(makeTexture(384, 384 * height / width, (ctx, w, h) => drawButton(ctx, w, h, item, hovered))),
    })).texture;
  }

  // Reserve only the most recently pointed-at page. Each cached drawing owns its
  // link and media rectangles so warming a page cannot move the live hit targets.
  let prepared = null;
  function projectTexture(id, name, index) {
    const key = `${id}:${name}:${index}`;
    if (prepared?.key === key) {
      const result = prepared;
      prepared = null;
      return result;
    }
    const shape = LAYOUTS[name];
    const boxes = {};
    const made = makePageTexture(shape.width, shape.height, (ctx, w, h, unit) => {
      drawProjectPage(ctx, w, h, shape, CONTENT[id], index, unit, boxes);
    });
    return { ...made, key, boxes };
  }

  function prepareProject(id, name) {
    if (lost || prepared?.key === `${id}:${name}:0`) return;
    const page = CONTENT[id].pages[0];
    if (page.image && !loadImage(page.image).ready) return;
    prepared?.texture.dispose();
    prepared?.background.dispose();
    prepared = projectTexture(id, name, 0);
    prepared.background = panelBackground(id, name);
    renderer.initTexture(prepared.background);
    if (page.video && !reducedMotion.matches) loadVideo(page.video);
    renderer.initTexture(prepared.texture);
  }

  function previewHighlight(name, width, height) {
    return keep(`preview-glow:${name}:${height}`, () => ({
      texture: makeTexture(320, 320 * height / width, (ctx, w, h) => drawButton(ctx, w, h, { kind: 'preview' }, true)),
    })).texture;
  }

  // Paint each screenshot once per grid shape. A late load only updates its own cached texture.
  function galleryTexture(card, grid, tall) {
    return keep(`preview:${card.id}:${tall}:${grid.height}`, () => {
      const { image, contain } = projectPreview(card.id);
      const entry = loadImage(image);
      const made = makePageTexture(grid.width, grid.height, (ctx, w, h) => {
        drawPreview(ctx, w, h, card.label, entry.ready ? entry.img : null, contain, tall);
      }, 512);
      if (!entry.ready) entry.promise.then(() => {
        if (!entry.ready || lost) return;
        made.paint();
        renderer.initTexture(made.texture);
      });
      return made;
    }).texture;
  }

  function timelineTextures(panelLayout) {
    const geo = timelineGeometry(panelLayout);
    const key = panelLayout.width > 1 ? 'wide' : 'tall';
    const lines = keep(`timeline-lines-${key}`, () => makePageTexture(panelLayout.width, panelLayout.height, (ctx, w, h, unit) => drawTimelineLines(ctx, geo, unit)));
    const highlight = keep(`timeline-glow-${key}`, () => {
      const painted = { entry: entryId };
      const made = makePageTexture(panelLayout.width, panelLayout.height, (ctx, w, h, unit) => {
        drawTimelineHighlight(ctx, geo, unit, entryById(painted.entry));
      }, 1024);
      // The glow belongs to one entry; repaint it only when that changed.
      made.show = id => {
        if (painted.entry === id) return;
        painted.entry = id;
        made.paint();
      };
      return made;
    });
    return { geo, lines, highlight };
  }

  function sheetTextures(panelLayout, content) {
    const key = panelLayout.width > 1 ? 'wide' : 'tall';
    const geo = sheetGeometry(panelLayout);
    // The side column: heading, lead and the two buttons, painted like a project page's text. Its button
    // boxes are kept with it, so a reused texture still gets clickable buttons.
    const side = keep(`sheet-side-${key}`, () => {
      const page = { heading: content.sheet.heading, lead: content.sheet.lead, links: content.sheet.links, equalLinks: true };
      let boxes = [];
      const made = makePageTexture(panelLayout.width, panelLayout.height, (ctx, w, h, unit) => {
        boxes = [];
        const rect = { x: geo.side.x * unit, y: geo.side.y * unit, w: geo.side.w * unit, h: geo.side.h * unit };
        let scale = panelLayout.width > 1 ? 1.1 : 1.5;
        while (scale > 0.6 && flowPage(ctx, page, null, rect, unit, scale, false) > rect.h) scale -= 0.05;
        flowPage(ctx, page, null, rect, unit, scale, true, boxes);
      });
      made.boxes = boxes;
      return made;
    });
    const image = loadImage(content.sheet.image);
    const map = image.ready
      ? keep(`sheet-map:${content.sheet.image}`, () => {
        const texture = textTexture(new Texture(image.img));
        texture.colorSpace = SRGBColorSpace;
        texture.needsUpdate = true;
        return { texture };
      }).texture
      : null;
    return { geo, side, image, map };
  }

  // Contact's textures for one panel shape. The page (Send and divider) and the card's faces
  // never change, so they are made once and kept (see warmUp); the fields and the status line are small
  // and repaint only when what they show changes.
  function contactTextures(panelLayout) {
    const geo = contactGeometry(panelLayout);
    const key = panelLayout.width > 1 ? 'wide' : 'tall';
    const page = keep(`contact-page-${key}`, () => makePageTexture(panelLayout.width, panelLayout.height, (ctx, w, h, unit) => drawContactPage(ctx, geo, unit)));
    const painter = (name, box, paint, keyOf) => keep(`contact-${name}-${key}`, () => {
      const painted = { key: null, value: null };
      const made = makePageTexture(box.w, box.h, (ctx, w, h, unit) => {
        if (painted.value) made.layout = paint(ctx, w, h, unit, painted.value);
      }, 1024);
      made.show = value => {
        const next = value ? keyOf(value) : '';
        if (painted.key === next) return;
        painted.key = next;
        painted.value = value;
        made.paint();
      };
      return made;
    });
    const fieldKey = field => JSON.stringify(field);
    const message = painter('message', geo.message, drawContactField, fieldKey);
    const reply = painter('reply', geo.reply, drawContactField, fieldKey);
    const status = painter('status', geo.status, (ctx, w, h, unit, value) => drawContactStatus(ctx, w, h, unit, value, geo.s), value => `${value.tone}:${value.text}`);
    // The faces repaint once their picture arrives.
    const face = loadImage(CONTACT.face);
    const qr = loadImage(CONTACT.qr.image);
    const card = (name, paint, image) => keep(`contact-card-${name}`, () => {
      const made = makePageTexture(CARD_ASPECT, 1, (ctx, w, h) => paint(ctx, w, h, image?.ready ? image.img : null), 1024);
      if (image && !image.ready) {
        image.promise.then(() => {
          if (!image.ready) return;
          made.paint();
          if (!lost) renderer.initTexture(made.texture);
        });
      }
      return made;
    });
    const rim = keep('contact-rim', () => makePageTexture(CARD_ASPECT, 1, (ctx, w, h) => {
      roundedRect(ctx, 3, 3, w - 6, h - 6, h * 0.07);
      const edge = ctx.createLinearGradient(0, 0, w * 0.32, h);
      for (const [at, color] of [[0, '#8db9ff'], [0.18, '#385c9b'], [0.37, '#e5f5ff'],
        [0.45, '#72a5ff'], [0.7, '#24467c'], [0.82, '#a1caff'], [1, '#172e5e']]) {
        edge.addColorStop(at, color);
      }
      ctx.fillStyle = edge;
      ctx.fill();
      ctx.strokeStyle = '#8cb2ee';
      ctx.lineWidth = 2;
      ctx.stroke();
    }, 768));
    const shadow = keep('contact-shadow', () => makePageTexture(1, 1, (ctx, w, h) => {
      const shade = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      shade.addColorStop(0, 'rgba(2, 9, 30, .98)');
      shade.addColorStop(0.55, 'rgba(2, 9, 30, .64)');
      shade.addColorStop(1, 'rgba(2, 9, 30, 0)');
      ctx.fillStyle = shade;
      ctx.fillRect(0, 0, w, h);
    }, 128));
    const front = card('front', drawCardFront, face);
    const back = card('back', drawCardBack, qr);
    return { geo, page, message, reply, status, rim, shadow, front, back };
  }

  function buildContact() {
    const textures = contactTextures(layout);
    const { geo } = textures;
    pageMesh = new Mesh(new PlaneGeometry(layout.width, layout.height), new MeshBasicMaterial({ map: textures.page.texture, transparent: true, depthWrite: false }));
    pageMesh.renderOrder = 1.5;
    pageMesh.position.set(0, 0, 0.006);
    pageMesh.userData.baseX = 0;
    pageFrame = { unit: textures.page.texture.image.width / layout.width, left: -layout.width / 2, top: layout.height / 2 };
    pagePaint = null;
    panelGroup.add(pageMesh);
    panelParts.push(pageMesh);
    const plane = (box, texture) => {
      const mesh = new Mesh(new PlaneGeometry(box.w, box.h), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, opacity: 0 }));
      const at = fromCorner(box.x + box.w / 2, box.y + box.h / 2);
      mesh.position.set(at.x, at.y, 0.007);
      mesh.renderOrder = 1.55;
      panelGroup.add(mesh);
      panelParts.push(mesh);
      return mesh;
    };
    // The card: a group that tilts toward the aim, holding one that turns it over, holding the two faces
    // back to back (each drawn from the front only, so exactly one shows at any angle).
    const at = fromCorner(geo.card.x + geo.card.w / 2, geo.card.y + geo.card.h / 2);
    const tilt = new Group();
    tilt.position.set(at.x, at.y, 0.012);
    panelGroup.add(tilt);
    const flip = new Group();
    tilt.add(flip);
    const shadow = plane({
      x: geo.card.x - geo.card.w * 0.13, y: geo.card.y + geo.card.h * 0.92,
      w: geo.card.w * 1.26, h: geo.card.h * 0.19,
    }, textures.shadow.texture);
    const face = (texture, back) => {
      const mesh = new Mesh(new PlaneGeometry(geo.card.w, geo.card.h), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, opacity: 0 }));
      mesh.renderOrder = 1.6;
      if (back) mesh.rotation.y = Math.PI;
      flip.add(mesh);
      panelParts.push(mesh);
      return mesh;
    };
    // Thin polished layers follow the face through its turn, including the QR side.
    const rims = [];
    for (const back of [false, true]) {
      for (let depth = 1; depth <= 3; depth++) {
        const rim = face(textures.rim.texture, back);
        rim.position.set(-0.004 * depth, -0.003 * depth, (back ? 1 : -1) * 0.005 * depth);
        rim.renderOrder = 1.6 - depth * 0.01;
        rims.push(rim);
      }
    }
    ct = {
      shadow, rims,
      geo,
      textures,
      message: plane(geo.message, textures.message.texture),
      reply: plane(geo.reply, textures.reply.texture),
      status: plane(geo.status, textures.status.texture),
      tilt,
      flip,
      front: face(textures.front.texture, false),
      back: face(textures.back.texture, true),
      cx: at.x,
      cy: at.y,
      tiltX: 0,
      tiltY: 0,
    };
    syncContactFields();
  }

  // One upload per idle callback. Never queue unrelated GPU work mid-zoom.
  let warmed = '';
  function* warmSteps(shape) {
    const panelLayout = LAYOUTS[shape];
    const tall = shape === 'detail-tall';
    const name = tall ? 'gallery-tall' : 'gallery-wide';
    const grid = galleryGrid(LAYOUTS[name], true);
    const cards = CONTENT.projects.items;
    loadImage(CONTENT[cards[0].id].pages[0].image);
    const sheetImage = loadImage(CONTENT.resume.sheet.image);
    for (const card of cards.slice(0, CARDS_PER_PAGE)) loadImage(projectPreview(card.id).image);
    loadImage(CONTACT.face);
    loadImage(CONTACT.qr.image);
    if (!running) {
      // Force first-use shader and model uploads on a tiny hidden viewport.
      renderer.setViewport(0, 0, 2, 2);
      renderer.render(scene, leftEye);
      renderer.render(maskScene, maskCamera);
      yield;
    }
    renderer.initTexture(panelBackground('projects', name));
    yield;
    const arrow = (tall ? ARROW_SIZE : 0.075) * ARROW_MARGIN;
    for (const item of listControls()) {
      const back = item.kind === 'back';
      item.disabled = item.id === 'prev';
      for (const hover of [false, true]) {
        renderer.initTexture(controlTexture(name, item, hover, back ? grid.backW : arrow, back ? grid.backH : arrow));
      }
      yield;
    }
    renderer.initTexture(previewHighlight(name, grid.width, grid.height));
    yield;
    for (const card of cards.slice(0, CARDS_PER_PAGE)) {
      renderer.initTexture(galleryTexture(card, grid, tall));
      yield;
    }
    if (!running) keepPrograms();
    yield;
    if (!running) prepareProject(cards[0].id, shape);
    yield;
    const { lines, highlight } = timelineTextures(panelLayout);
    const { side, map } = sheetTextures(panelLayout, CONTENT.resume);
    if (!map) sheetImage.promise.then(() => idle(() => {
      if (sheetImage.ready && !lost) renderer.initTexture(sheetTextures(panelLayout, CONTENT.resume).map);
    }));
    for (const texture of [lines.texture, highlight.texture, side.texture, map]) {
      if (texture) renderer.initTexture(texture);
      yield;
    }
    const skills = skillsTextures(LAYOUTS[tall ? shape : 'skills-wide']);
    for (const layer of [skills.back, skills.threads, skills.cards, skills.lit, skills.overlay, skills.chip]) {
      renderer.initTexture(layer.texture);
      yield;
    }
    const contact = contactTextures(panelLayout);
    for (const layer of [contact.page, contact.message, contact.reply, contact.status, contact.rim, contact.shadow, contact.front, contact.back]) {
      renderer.initTexture(layer.texture);
      yield;
    }
    for (const card of cards.slice(CARDS_PER_PAGE)) {
      renderer.initTexture(galleryTexture(card, grid, tall));
      yield;
    }
  }

  function warmUp() {
    const shape = innerWidth / innerHeight > 1.05 ? 'detail-wide' : 'detail-tall';
    if (warmed === shape || lost) return;
    warmed = shape;
    const steps = warmSteps(shape);
    const advance = () => {
      if (lost || warmed !== shape) return;
      if (zoom && zoom.progress < 1) {
        setTimeout(advance, 100);
        return;
      }
      if (!steps.next().done) idle(advance);
    };
    advance();
  }

  // three.js frees a shader program as soon as no material uses it, so a program compiled ahead of time
  // would be thrown away and compiled again at the swap (measured: 20-55 ms in one frame). One small
  // material of each kind the timeline, the resume and the project pictures use is kept alive, never
  // drawn, so their programs stay compiled. Compiled against the real scene, so the programs match.
  let programsKept = false;
  function keepPrograms() {
    if (programsKept) return;
    programsKept = true;
    const dummy = makeTexture(4, 4, ctx => ctx.fillRect(0, 0, 4, 4));
    const keepScene = new Scene();
    // sRGB video uses a different shader than the still underneath it.
    const video = new VideoTexture(document.createElement('video'));
    video.colorSpace = SRGBColorSpace;
    for (const material of [
      revealMaterial(dummy, { reveal: { value: 1 }, axis: { value: 0 } }),
      new MeshBasicMaterial({ map: dummy, alphaMap: dummy, transparent: true, depthWrite: false }),
      new MeshBasicMaterial({ map: video, alphaMap: dummy, transparent: true, depthWrite: false }),
      new MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }),
    ]) {
      material.opacity = 0; // drawn once, invisibly
      const mesh = new Mesh(new PlaneGeometry(0.01, 0.01), material);
      mesh.position.z = -PANEL_DISTANCE;
      keepScene.add(mesh);
    }
    renderer.compile(keepScene, leftEye, scene);
    // The browser finishes compiling a program only when it is first drawn, so draw them once now (fully
    // transparent, on the hidden canvas; the menu clears it before its first frame).
    const lights = scene.children.filter(child => child.isLight);
    keepScene.add(...lights.map(light => light.clone()));
    keepScene.environment = scene.environment;
    renderer.setViewport(0, 0, 2, 2);
    renderer.render(keepScene, leftEye);
    renderer.clear();
  }
  const idle = fn => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 400 }) : setTimeout(fn, 32));

  function buildTimeline() {
    const geo = timelineGeometry(layout);
    const uniforms = { reveal: { value: 0 }, axis: { value: geo.axis === 'x' ? 0 : 1 } };
    tl = { geo, uniforms, prints: [], photoClock: 0, cardOffset: 0 };
    const plane = (texture, w, h, order, z, material) => {
      const mesh = new Mesh(new PlaneGeometry(w, h), material ?? new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, opacity: 0 }));
      mesh.renderOrder = order;
      mesh.position.z = z;
      panelGroup.add(mesh);
      panelParts.push(mesh);
      return mesh;
    };
    // The line and its labels, then the chosen entry's glow over it: both drawn on by the reveal.
    const { lines, highlight } = timelineTextures(layout);
    highlight.show(entryId);
    tl.lines = plane(null, layout.width, layout.height, 1.2, 0.004, revealMaterial(lines.texture, uniforms));
    tl.highlight = plane(null, layout.width, layout.height, 1.25, 0.005, revealMaterial(highlight.texture, uniforms));
    tl.paintHighlight = () => highlight.show(entryId);

    // NOW: a ring that keeps pulsing out of the end of every line still going on.
    const pulseTexture = keep('timeline-pulse', () => ({ texture: makeTexture(128, 128, (ctx, w) => {
      ctx.beginPath();
      ctx.arc(w / 2, w / 2, w * 0.4, 0, Math.PI * 2);
      ctx.lineWidth = w * 0.06;
      ctx.strokeStyle = 'rgba(190, 212, 255, 1)';
      ctx.stroke();
    }) })).texture;
    tl.pulses = nowPoints(geo).map(point => {
      const now = fromCorner(point.x, point.y);
      const pulse = plane(pulseTexture, 0.05, 0.05, 1.22, 0.0045);
      pulse.position.x = now.x;
      pulse.position.y = now.y;
      return pulse;
    });

    if (geo.intro) {
      const introHeight = 0.24;
      const { texture } = keep('timeline-intro', () => makePageTexture(geo.intro.w, introHeight, drawTimelineIntro, 1536));
      tl.intro = plane(texture, geo.intro.w, introHeight, 1.3, 0.006);
      const at = fromCorner(geo.intro.x + geo.intro.w / 2, geo.intro.y + introHeight / 2);
      tl.intro.position.x = at.x;
      tl.intro.position.y = at.y;
    }

    // The card: one canvas per panel shape, kept, and repainted when the chosen entry changes.
    const card = geo.card;
    const { texture } = keep(`timeline-card-${layoutName}`, () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1280;
      canvas.height = Math.round((canvas.width * card.h) / card.w);
      const made = textTexture(new CanvasTexture(canvas));
      made.colorSpace = SRGBColorSpace;
      return { texture: made };
    });
    const canvas = texture.image;
    tl.cardCanvas = canvas;
    tl.cardUnit = canvas.width / card.w;
    tl.cardTexture = texture;
    tl.card = plane(texture, card.w, card.h, 1.5, 0.007);
    const at = fromCorner(card.x + card.w / 2, card.y + card.h / 2);
    tl.card.position.x = at.x;
    tl.cardBaseY = at.y;
    tl.card.position.y = at.y;
    const ctx = canvas.getContext('2d');
    const photoWidth = geo.axis === 'y' ? (card.x + card.w - geo.photos.x) * tl.cardUnit : 0;
    const scaleKey = `${layoutName}:${canvas.width}x${canvas.height}`;
    if (!cardScales.has(scaleKey)) cardScales.set(scaleKey, cardScale(ctx, canvas.width, canvas.height, tl.cardUnit, photoWidth));
    tl.cardScale = cardScales.get(scaleKey);
    paintCard();
    buildPrints();
  }

  function paintCard() {
    const entry = entryById(entryId);
    const { cardCanvas: canvas, cardUnit: unit, geo } = tl;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const sidePhotos = geo.axis === 'y' && entry.photos?.length;
    const textWidth = sidePhotos ? (geo.photos.x - geo.card.x) * unit : canvas.width;
    const { height } = flowCard(ctx, entry, canvas.width, unit, tl.cardScale, false, textWidth);
    const glassHeight = sidePhotos ? Math.max(height, (geo.photos.y - geo.card.y + geo.photos.h + 0.02) * unit) : height;
    drawCardGlass(ctx, canvas.width, Math.min(canvas.height, glassHeight), unit);
    tl.cardBoxes = flowCard(ctx, entry, canvas.width, unit, tl.cardScale, true, textWidth).boxes;
    tl.cardTexture.needsUpdate = true;
  }

  // The card's project buttons: transparent buttons over the pills painted on the card.
  function placeGotoItems() {
    const { geo, cardUnit: unit } = tl;
    const left = -layout.width / 2 + geo.card.x;
    const top = layout.height / 2 - geo.card.y;
    for (const item of items) {
      if (item.kind !== 'goto') continue;
      dropMesh(item.idle);
      dropMesh(item.glow);
      const box = tl.cardBoxes.find(candidate => candidate.id === item.target);
      const w = box ? box.w / unit : 0.01;
      const h = box ? box.h / unit : 0.01;
      item.radius = box ? box.r / box.w : 0.04;
      item.flat = true;
      item.idle = itemMesh(item, false, 2, w, h);
      item.glow = itemMesh(item, true, 3, w, h);
      if (!box) {
        item.base = new Vector3(0, 0, -1);
        item.rect = { x: 99, y: 99, w: 0, h: 0 };
        continue;
      }
      const x = left + (box.x + box.w / 2) / unit;
      const y = top - (box.y + box.h / 2) / unit;
      item.base = new Vector3(x, y, 0.011);
      item.rect = { x, y, w, h };
    }
  }

  // The chosen entry's photos as prints, fanned out beside the card (inside it on a phone).
  function buildPrints() {
    for (const mesh of tl.prints) dropMesh(mesh);
    tl.prints = [];
    tl.photoClock = 0;
    const entry = entryById(entryId);
    const photos = (entry.photos ?? []).slice(0, 3);
    if (!photos.length) return;
    const owner = tl;
    const loads = photos.map(photo => loadImage(photo.src));
    const pending = loads.filter(load => !load.ready);
    if (pending.length) {
      // Rebuild once the missing ones arrive; one that fails stays out (no retry loop).
      Promise.all(pending.map(load => load.promise)).then(results => {
        if (results.some(result => result.ready) && tl === owner && entryById(entryId) === entry) buildPrints();
      });
      if (pending.length === loads.length) return;
    }
    const rect = tl.geo.photos;
    const ready = photos.map((photo, i) => ({ photo, load: loads[i] })).filter(({ load }) => load.ready);
    const height = rect.h * (ready.length > 1 ? 0.9 : 0.96);
    const tilts = [-0.06, 0.045, -0.025];
    ready.forEach(({ photo, load }, i) => {
      const aspect = MathUtils.clamp(load.img.naturalWidth / load.img.naturalHeight, 0.75, 1.5);
      const width = Math.min(rect.w * 0.9, height * aspect * 0.92);
      const texture = makeTexture(640, (640 * height) / width, (ctx, w, h) => drawPrint(ctx, w, h, load.img, photo.caption));
      const mesh = new Mesh(new PlaneGeometry(width, height), new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, opacity: 0 }));
      const n = ready.length;
      const cx = n === 1 ? rect.x + rect.w / 2 : rect.x + width / 2 + (i * (rect.w - width)) / (n - 1);
      const at = fromCorner(cx, rect.y + rect.h / 2);
      mesh.position.set(at.x, at.y, 0.0075 + i * 0.0006);
      mesh.rotation.z = reducedMotion.matches ? 0 : tilts[i % tilts.length];
      mesh.userData.baseY = at.y;
      mesh.renderOrder = 1.55 + i * 0.01;
      panelGroup.add(mesh);
      panelParts.push(mesh);
      tl.prints.push(mesh);
    });
  }

  // Keep everything that depends on the chosen entry in step: the card's project buttons (and their
  // hidden twins), the words screen readers hear, and, when the panel is built, its card, glow and photos.
  function syncEntry() {
    const entry = entryById(entryId);
    const projects = (entry.card.projects ?? []).filter(id => PROJECT_DETAILS[id]);
    for (const item of items) {
      if (item.kind !== 'goto') continue;
      item.target = projects[item.slot] ?? null;
      item.disabled = !item.target;
      item.button.hidden = !item.target;
      item.button.textContent = item.target ? `Open the ${PROJECT_DETAILS[item.target].card.label} project` : '';
    }
    // Tab from the chosen logo reaches its project buttons next (focusing a logo chooses it, so they
    // must not sit after the later logos).
    const node = items.find(item => item.entry === entryId);
    if (node?.button.isConnected) node.button.after(...items.filter(item => item.kind === 'goto').map(item => item.button));
    for (const id of projects) {
      const image = PROJECT_DETAILS[id].pages[0]?.image;
      if (image) loadImage(image);
    }
    const { card } = entry;
    pageStatus.textContent = [
      `${entry.name}.`, `${card.kicker}.`, `${card.title}, ${card.org}.`,
      ...(card.bullets ?? []).map(bullet => `${bulletText(bullet)}.`),
      projects.length ? `Projects: ${projects.map(id => PROJECT_DETAILS[id].card.label).join(', ')}.` : '',
    ].filter(Boolean).join(' ');
    if (!pageStatus.isConnected) menu.append(pageStatus);
    if (tl && builtContent === contentId) {
      paintCard();
      tl.paintHighlight();
      placeGotoItems();
      buildPrints();
    }
  }

  // ---- Skills: two boxes joined by threads (skills-data.js) ------------------------------------------

  // The panel's layers for one panel shape. The boxes, the faint threads and the cards never change, so
  // they are made once and kept (see warmUp); the lit threads, the overlay and the chip are repainted
  // only when what is lit changes.
  function skillsTextures(panelLayout) {
    const geo = skillsGeometry(panelLayout);
    const key = panelLayout.width > 1 ? 'wide' : 'tall';
    const { width: w, height: h } = panelLayout;
    const back = keep(`skills-back-${key}`, () => makePageTexture(w, h, (ctx, cw, ch, unit) => drawSkillsBack(ctx, geo, unit)));
    const threads = keep(`skills-threads-${key}`, () => makePageTexture(w, h, (ctx, cw, ch, unit) => drawSkillThreads(ctx, geo, unit, skillLinks(geo), false), 1024));
    const cards = keep(`skills-cards-${key}`, () => {
      const made = makePageTexture(w, h, (ctx, cw, ch, unit) => drawSkillCards(ctx, geo, unit));
      // The pictures arrive later: repaint once they are all in (one that fails keeps its blank square).
      // Painted only with pictures already loaded, so a failed one is not asked for again here.
      const loads = PROJECT_ORDER.map(id => PROJECT_DETAILS[id].pages[0]?.image).filter(Boolean).map(src => loadImage(src));
      if (loads.some(load => !load.ready)) {
        Promise.all(loads.map(load => load.promise)).then(() => idle(() => {
          made.paint();
          if (!lost) renderer.initTexture(made.texture);
        }));
      }
      return made;
    });
    const selectionKey = sel => (sel ? `${sel.type}:${sel.id}` : '');
    const painter = (name, boxW, boxH, paint) => keep(`skills-${name}-${key}`, () => {
      const painted = { key: selectionKey(skillSel), sel: skillSel };
      const made = makePageTexture(boxW, boxH, (ctx, cw, ch, unit) => paint(ctx, cw, ch, unit, painted.sel), 1024);
      made.show = sel => {
        const next = selectionKey(sel);
        if (painted.key === next) return;
        painted.key = next;
        painted.sel = sel;
        made.paint();
      };
      return made;
    });
    const lit = painter('lit', w, h, (ctx, cw, ch, unit, sel) => {
      const shown = skillSelection(sel);
      if (shown) drawSkillThreads(ctx, geo, unit, skillLinks(geo, shown.filter), true);
    });
    const overlay = painter('overlay', w, h, (ctx, cw, ch, unit, sel) => drawSkillsOverlay(ctx, geo, unit, sel));
    const chip = painter('chip', geo.chip.w, geo.chip.h, (ctx, cw, ch, unit, sel) => drawSkillChip(ctx, cw, ch, unit, geo, sel));
    return { geo, back, threads, cards, lit, overlay, chip };
  }

  function buildSkills() {
    const textures = skillsTextures(layout);
    const { geo } = textures;
    // Out from the skills: left to right, or right to left when mirrored (axis 2 measures from the right).
    const uniforms = { reveal: { value: 0 }, axis: { value: geo.mirror ? 2 : 0 } };
    sk = { geo, textures, uniforms };
    const add = (w, h, order, z, material) => {
      material.opacity = 0;
      const mesh = new Mesh(new PlaneGeometry(w, h), material);
      mesh.renderOrder = order;
      mesh.position.z = z;
      panelGroup.add(mesh);
      panelParts.push(mesh);
      return mesh;
    };
    const basic = texture => new MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false });
    for (const made of [textures.lit, textures.overlay, textures.chip]) made.show(skillSel);
    const { width: w, height: h } = layout;
    // Back to front: boxes and rows, faint threads, the (opaque) cards, the overlay, lit threads, the chip.
    sk.back = add(w, h, 1.2, 0.004, basic(textures.back.texture));
    sk.threads = add(w, h, 1.22, 0.0045, revealMaterial(textures.threads.texture, uniforms));
    // Keep the two-column labels readable when many connections are highlighted.
    sk.lit = add(w, h, geo.mirror ? 1.37 : 1.26, 0.005, revealMaterial(textures.lit.texture, uniforms));
    sk.cards = add(w, h, 1.3, 0.006, basic(textures.cards.texture));
    sk.overlay = add(w, h, 1.35, 0.0065, basic(textures.overlay.texture));
    sk.chip = add(geo.chip.w, geo.chip.h, 1.4, 0.007, basic(textures.chip.texture));
    const at = fromCorner(geo.chip.x + geo.chip.w / 2, geo.chip.y + geo.chip.h / 2);
    sk.chip.position.x = at.x;
    sk.chip.position.y = at.y;
  }

  const sameSelection = (a, b) => (a?.type ?? '') === (b?.type ?? '') && (a?.id ?? '') === (b?.id ?? '');
  const itemSelection = item => (item?.kind === 'skill' ? { type: 'skill', id: item.skill } : item?.kind === 'work' ? { type: 'work', id: item.target } : null);

  function selectSkill(sel) {
    if (!sel || sameSelection(sel, skillSel)) return;
    skillSel = sel;
    syncSkills();
  }

  // Keep the words screen readers hear and, when the panel is built, its lit layers in step.
  function syncSkills() {
    if (!skillSel) {
      pageStatus.textContent = `${CONTENT.skills.title}. ${SKILLS.length} skills and ${PROJECT_ORDER.length} projects. ${skillChipWords(null).line}`;
    } else if (skillSel.type === 'skill') {
      const skill = skillById(skillSel.id);
      pageStatus.textContent = `${skill.name}, used in ${plural(skill.projects.length, 'project')}: ${skill.projects.map(projectLabel).join(', ')}. ${skill.line}`;
    } else {
      pageStatus.textContent = `${projectLabel(skillSel.id)}, ${PROJECT_KINDS[skillSel.id] ?? 'a project'}. Skills: ${listWords(skillsOf(skillSel.id).map(skill => skill.name))}.`;
    }
    if (!pageStatus.isConnected) menu.append(pageStatus);
    if (sk && builtContent === contentId) for (const made of [sk.textures.lit, sk.textures.overlay, sk.textures.chip]) made.show(skillSel);
  }

  // Arrow keys on Skills: Up / Down through the skills (or the project cards), Right from a skill to its
  // first project, Left from a project in the first column to its first skill (mirrored on a phone).
  function skillKey(current, pressed) {
    // On a phone the sides are swapped, so Left and Right swap with them.
    const swap = { ArrowLeft: 'ArrowRight', ArrowRight: 'ArrowLeft' };
    const key = sk?.geo.mirror ? swap[pressed] ?? pressed : pressed;
    const skillItems = items.filter(item => item.kind === 'skill');
    const works = items.filter(item => item.kind === 'work');
    const columns = sk?.geo.columns ?? 1;
    if (current.kind === 'skill') {
      const i = skillItems.indexOf(current);
      if (key === 'ArrowUp') return skillItems[i - 1];
      if (key === 'ArrowDown') return skillItems[i + 1];
      if (key === 'ArrowRight') return works.find(work => skillById(current.skill).projects.includes(work.target));
      return null;
    }
    if (current.kind === 'work') {
      const i = works.indexOf(current);
      if (key === 'ArrowUp') return works[i - columns];
      if (key === 'ArrowDown') return works[i + columns];
      if (key === 'ArrowRight') return i % columns < columns - 1 ? works[i + 1] : null;
      if (key === 'ArrowLeft') return i % columns > 0 ? works[i - 1] : skillItems.find(item => skillById(item.skill).projects.includes(current.target));
    }
    return null;
  }

  // ---- Resume sheet ---------------------------------------------------------------------------

  // Where the sheet and its side column go, in panel units from the top left corner.
  function sheetGeometry(panelLayout = layout) {
    if (panelLayout.width > 1) {
      return { view: { x: 0.06, y: 0.19, w: 1.02, h: 0.64 }, side: { x: 1.13, y: 0.19, w: 0.31, h: 0.42 } };
    }
    return { view: { x: 0.06, y: 0.18, w: 0.8, h: 0.86 }, side: { x: 0.06, y: 1.08, w: 0.8, h: 0.24 } };
  }

  // The sheet is the whole page image in a fixed window: its texture shows a slice (repeat) and scrolling
  // moves the slice (offset), so a scroll changes a uniform, never a canvas.
  function buildSheet() {
    const content = CONTENT[contentId];
    const geo = sheetGeometry();
    sheet = { geo, mesh: null, track: null, thumb: null, repeat: 1 };
    const { side, image: entry, map } = sheetTextures(layout, content);
    pageBoxes.links = side.boxes;
    pageMesh = new Mesh(new PlaneGeometry(layout.width, layout.height), new MeshBasicMaterial({ map: side.texture, transparent: true, depthWrite: false }));
    pageMesh.renderOrder = 1.5;
    pageMesh.position.set(0, 0, 0.006);
    pageMesh.userData.baseX = 0;
    pageFrame = { unit: side.texture.image.width / layout.width, left: -layout.width / 2, top: layout.height / 2 };
    pagePaint = null;
    panelGroup.add(pageMesh);
    panelParts.push(pageMesh);

    if (!map) {
      const built = sheet;
      entry.promise.then(() => {
        if (sheet === built && entry.ready && running) buildPanel(layoutName);
      });
      return;
    }
    const { view } = geo;
    // The page is as wide as the window; the window shows `repeat` of its height.
    const pageHeight = view.w * (entry.img.naturalHeight / entry.img.naturalWidth);
    sheet.repeat = Math.min(1, view.h / pageHeight);
    map.repeat.set(1, sheet.repeat);
    sheet.map = map;
    const mesh = new Mesh(
      new PlaneGeometry(view.w, view.h),
      new MeshBasicMaterial({ map, alphaMap: mediaMask({ w: view.w, h: view.h }), transparent: true, depthWrite: false, opacity: 0 }),
    );
    const at = fromCorner(view.x + view.w / 2, view.y + view.h / 2);
    mesh.position.set(at.x, at.y, 0.004);
    mesh.renderOrder = 1.3;
    panelGroup.add(mesh);
    panelParts.push(mesh);
    sheet.mesh = mesh;
    if (sheet.repeat >= 1) return;
    // A thin scroll bar beside the sheet: the track, and a thumb as tall as the visible share.
    const bar = (height, color, opacity, order) => {
      const part = new Mesh(new PlaneGeometry(0.008, height), new MeshBasicMaterial({ color, transparent: true, depthWrite: false, opacity }));
      part.renderOrder = order;
      panelGroup.add(part);
      panelParts.push(part);
      part.userData.opacity = opacity;
      return part;
    };
    const x = -layout.width / 2 + view.x + view.w + 0.016;
    sheet.track = bar(view.h, 0xffffff, 0.12, 1.31);
    sheet.track.position.set(x, at.y, 0.004);
    sheet.thumb = bar(view.h * sheet.repeat, 0xa3bcff, 0.85, 1.32);
    sheet.thumb.position.set(x, at.y, 0.005);
  }

  // Scroll the sheet a step (down = +1). Returns false at the top going up (so the panel can zoom out).
  function scrollSheet(step) {
    if (!sheet || sheet.repeat >= 1) return step > 0;
    if (step < 0 && sheetTarget <= 0.001) return false;
    sheetTarget = MathUtils.clamp(sheetTarget + step * 0.3, 0, 1);
    return true;
  }

  // Is the aim (`hit`, panel units from the centre, y up) over a sheet that can scroll?
  function overSheet() {
    if (!running || stopping || !isSheet(contentId) || !sheet?.mesh || sheet.repeat >= 1) return false;
    const { view } = sheet.geo;
    const corner = fromCorner(view.x, view.y);
    return hit.x >= corner.x && hit.x <= corner.x + view.w && hit.y <= corner.y && hit.y >= corner.y - view.h;
  }

  // Follows a grab: the page moves with the aim, one to one (aiming higher pulls it up, scrolling down).
  function dragSheet(grab) {
    if (!sheet?.mesh || sheet.repeat >= 1) return;
    const travel = sheet.geo.view.h / sheet.repeat - sheet.geo.view.h;
    sheetTarget = MathUtils.clamp(grab.start + (hit.y - grab.hitY) / travel, 0, 1);
  }

  function selectEntry(id) {
    if (id === entryId || !entryById(id)) return;
    entryId = id;
    cardFade = reducedMotion.matches ? 1 : 0;
    syncEntry();
  }

  // Left / Right step through the entries in time order.
  function stepEntry(step) {
    const index = ENTRY_INDEX.get(entryId) + step;
    if (index < 0 || index >= EXPERIENCE.length) return;
    selectEntry(EXPERIENCE[index].id);
    const node = items.find(item => item.entry === entryId);
    if (node && menu.contains(document.activeElement)) node.button.focus({ preventScroll: true });
  }

  function buildPanel(name) {
    disposePanel();
    layoutName = name;
    builtContent = contentId;
    const content = CONTENT[contentId];
    layout = LAYOUTS[name];
    const listPaged = Boolean(content.list) && pageCount() > 1;
    const background = new Mesh(
      new PlaneGeometry(layout.width, layout.height),
      new MeshBasicMaterial({
        map: prepared?.key === `${contentId}:${name}:${pageIndex}` ? prepared.background : panelBackground(contentId, name, pageIndex),
        transparent: true,
        depthWrite: false,
      }),
    );
    background.renderOrder = 1;
    background.userData.opacity = 1;
    panelGroup.add(background);
    panelParts.push(background);

    const grid = content.list ? galleryGrid(layout, listPaged) : null;
    const pad = grid?.pad ?? 0.06;
    if (content.timeline) buildTimeline();
    if (content.skills) buildSkills();
    if (content.sheet) buildSheet();
    if (content.contact) buildContact();
    if (content.pages) {
      // The page texture covers the whole panel; the panel itself draws the title and header line.
      const boxWidth = layout.width;
      const boxHeight = layout.height;
      const page = content.pages[pageIndex];
      const { texture, paint, boxes } = projectTexture(contentId, name, pageIndex);
      pageBoxes = boxes;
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
    const gap = grid?.gap ?? (layout.columns === 3 ? 0.045 : 0.05);
    const gridWidth = layout.width - pad * 2;
    const gridHeight = layout.height - layout.header - pad * 0.8 - gap * 0.5;
    const buttonWidth = grid?.width ?? (gridWidth - gap * (layout.columns - 1)) / layout.columns;
    const buttonHeight = grid?.height ?? (gridHeight - gap * (layout.rows - 1)) / layout.rows;
    const top = layout.height / 2 - layout.header - (grid ? gap : gap * 0.5);
    let cardIndex = 0;
    items.forEach(item => {
      const make = (hovered, order, width, height) => {
        const textureWidth = 320;
        const paint = () => makeTexture(textureWidth, textureWidth * height / width, (ctx, w, h) => drawButton(ctx, w, h, item, hovered));
        // A timeline logo looks the same every time: keep its two textures instead of repainting them.
        let map;
        if (item.kind === 'node') map = keep(`node:${item.entry}:${hovered}`, () => ({ texture: paint() })).texture;
        else if (item.kind === 'preview') map = hovered
          ? previewHighlight(name, width, height)
          : galleryTexture(item, grid, layout.columns === 2);
        else if (!item.kind || item.kind === 'back' || item.kind === 'arrow') {
          map = controlTexture(name, item, hovered, width, height);
        } else map = paint();
        const mesh = new Mesh(
          new PlaneGeometry(width, height),
          new MeshBasicMaterial({
            map,
            transparent: true,
            depthWrite: false,
          }),
        );
        mesh.renderOrder = order;
        panelGroup.add(mesh);
        panelParts.push(mesh);
        return mesh;
      };
      if (item.kind === 'node') {
        // A logo on the timeline; the button is a little bigger than the badge so its glow fits.
        const { geo } = tl;
        const entry = entryById(item.entry);
        item.t = entryT(geo, entry); // the line's reveal pops the logo in as it reaches it
        const p = timelinePoint(geo, item.t, entry.lane);
        const { x, y } = fromCorner(p.x, p.y);
        const size = geo.node * 3;
        item.idle = make(false, 2, size, size);
        item.glow = make(true, 3, size, size);
        // Flat, like a link: lifted towards the viewer it would slide off its place on the line.
        item.flat = true;
        item.base = new Vector3(x, y, 0.012);
        item.rect = { x, y, w: geo.node * 2, h: geo.node * 2 };
        buttonRects.push(item.rect);
        return;
      }
      if (item.kind === 'skill' || item.kind === 'work') {
        // Over its row or card on the panel; it lights up in place.
        const box = item.kind === 'skill' ? sk.geo.rows[SKILL_INDEX.get(item.skill)] : sk.geo.cards.find(card => card.id === item.target);
        const w = box.w;
        const h = item.kind === 'skill' ? box.h * 0.8 : box.h;
        const { x, y } = fromCorner(box.x + box.w / 2, box.y + box.h / 2);
        item.radius = item.kind === 'skill' ? h / 2 / w : 0.012 / w;
        item.flat = true;
        item.hitPad = item.kind === 'skill' ? box.h * 0.1 : Math.max(0, (sk.geo.cardStep - box.h) / 2);
        // Lit only on hover: the resting mesh would be empty, so it is never drawn, and the glow's
        // texture is kept, so returning to Skills makes no new canvases.
        item.idle = new Mesh(new PlaneGeometry(0.001, 0.001), new MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 }));
        item.idle.visible = false;
        panelGroup.add(item.idle);
        panelParts.push(item.idle);
        const glow = keep(`skills-glow:${item.id}:${layoutName}`, () => ({
          texture: makeTexture(320, (320 * h) / w, (ctx, cw, ch) => drawButton(ctx, cw, ch, item, true)),
        }));
        item.glow = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: glow.texture, transparent: true, depthWrite: false }));
        item.glow.renderOrder = 3;
        panelGroup.add(item.glow);
        panelParts.push(item.glow);
        item.base = new Vector3(x, y, 0.0068);
        item.rect = { x, y, w, h };
        buttonRects.push(item.rect);
        return;
      }
      if (item.kind === 'goto') return; // placed over the card's pills (placeGotoItems)
      if (item.kind === 'arrow') {
        // Previous / next flank the page counter at the bottom centre (the controller covers the corners).
        // A wide project page has them at the bottom left, beside "1 / 3" and the next page's heading.
        const pagerLeft = item.page && layout.width > 1;
        const size = pagerLeft ? PAGER_ARROW : grid && layout.width > 1 ? 0.075 : ARROW_SIZE;
        const x = pagerLeft
          ? -layout.width / 2 + 0.06 + size / 2 + (item.id === 'next' ? size + 0.012 : 0)
          : (item.id === 'next' ? 1 : -1) * (grid && layout.width < 1 ? 0.15 : 0.21);
        const footerY = grid ? GALLERY_FOOTER / 2 : PAGE_BOTTOM + PAGE_FOOTER / 2;
        const y = pagerLeft ? layout.height / 2 - PAGER_Y : -layout.height / 2 + footerY;
        item.idle = make(false, 2, size * ARROW_MARGIN, size * ARROW_MARGIN);
        item.glow = make(true, 3, size * ARROW_MARGIN, size * ARROW_MARGIN);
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
      if (ct && (item.kind === 'field' || item.kind === 'send' || item.kind === 'tile' || item.kind === 'card')) {
        // Over its painted box (or the card). Lit only on hover, like a link: the resting mesh would be
        // empty, so it is never drawn, and the glow's texture is kept, so reopening Contact paints nothing.
        const { geo } = ct;
        const box = item.kind === 'tile' ? geo.tiles[item.index]
          : item.kind === 'send' ? geo.send
            : item.kind === 'card' ? geo.card
              : item.element === messageField ? geo.message : geo.reply;
        const { x, y } = fromCorner(box.x + box.w / 2, box.y + box.h / 2);
        item.radius = 0.016 / box.w;
        if (item.kind === 'field') item.fieldTop = FIELD_LABEL_HEIGHT * geo.s / box.w;
        item.flat = true;
        const hidden = () => {
          const mesh = new Mesh(new PlaneGeometry(0.001, 0.001), new MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0 }));
          mesh.visible = false;
          panelGroup.add(mesh);
          panelParts.push(mesh);
          return mesh;
        };
        item.idle = hidden();
        if (item.kind === 'card') {
          item.glow = hidden(); // the card answers by tilting
        } else {
          const glow = keep(`contact-glow:${item.id}:${layoutName}`, () => ({
            texture: makeTexture(320, (320 * box.h) / box.w, (ctx, cw, ch) => drawButton(ctx, cw, ch, item, true)),
          }));
          item.glow = new Mesh(new PlaneGeometry(box.w, box.h), new MeshBasicMaterial({ map: glow.texture, transparent: true, depthWrite: false }));
          item.glow.renderOrder = 3;
          panelGroup.add(item.glow);
          panelParts.push(item.glow);
        }
        item.base = new Vector3(x, y, 0.009);
        item.rect = { x, y, w: box.w, h: box.h };
        if (item.kind === 'tile') {
          // The glow follows the card even as the face tilts and rises.
          ct.flip.add(item.glow);
          item.base.set(box.x + box.w / 2 - geo.card.w / 2, geo.card.h / 2 - box.y - box.h / 2, 0.001);
          item.rect.x = ct.cx + item.base.x;
          item.rect.y = ct.cy + item.base.y;
        }
        buttonRects.push(item.rect);
        return;
      }
      if (item.kind === 'back') {
        // The back pill sits in the header, right-aligned. On wide panels it widens for a longer list name;
        // on tall (phone) panels the title needs the room, so the label shrinks to fit instead.
        const scale = content.pages ? 0.9 : 1;
        const w = grid ? grid.backW : scale * (layout.width > 1 ? 0.18 : 0.22);
        const h = grid ? grid.backH : scale * (layout.width > 1 ? 0.06 : 0.085);
        const x = layout.width / 2 - pad - w / 2;
        const header = content.pages && layout.width > 1 ? LAYOUTS['gallery-wide'].header : layout.header;
        const y = layout.height / 2 - header * 0.55;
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
    if (tl) placeGotoItems();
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
  // It runs from 0 to 1 along z and is scaled to length. It can bend (a quadratic curve, like a Quest
  // ray snapping onto a target): `rayBend` is the offset at the middle, in the ray's own space, and the
  // vertex shader adds `rayBend * 4s(1 - s)` at each point s along it. Straight, the offset is zero.
  const rayGeometry = new CylinderGeometry(0.0034, 0.0034, 1, 8, 24, true);
  rayGeometry.rotateX(Math.PI / 2);
  rayGeometry.translate(0, 0, 0.5);
  const rayMaterial = new MeshBasicMaterial({
    color: 0xd6e6ff,
    alphaMap: makeRayAlpha(),
    transparent: true,
    depthWrite: false,
    opacity: 0,
  });
  const rayBend = { value: new Vector3() };
  rayMaterial.onBeforeCompile = shader => {
    shader.uniforms.rayBend = rayBend;
    shader.vertexShader = `uniform vec3 rayBend;\n${shader.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ntransformed += rayBend * (4.0 * position.z * (1.0 - position.z));',
    );
  };
  rayMaterial.customProgramCacheKey = () => 'bending-ray';
  const ray = new Mesh(rayGeometry, rayMaterial);
  ray.renderOrder = 5;
  scene.add(ray);

  // -- State
  const aim = { ...DEFAULT_AIM };
  const aimPoint = new Vector3();
  const tip = new Vector3();
  const hit = new Vector3();
  const local = new Vector3();
  const eye = new Vector3();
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
  // Experience: the logo the ray has bent onto. It holds while the aim stays near it (SNAP_RELEASE,
  // panel units), even off the logo, until the aim reaches another button or moves well away.
  let snapItem = null;
  const SNAP_RELEASE = 0.13; // 18% more travel after catching a logo
  let bendAmount = 0; // 0 straight .. 1 fully on the logo, eased
  const snapEnd = new Vector3(); // where the bent ray ends (kept after a release, so it eases back)
  const curveEnd = new Vector3();
  const rayControl = new Vector3();
  const rayInverse = new Quaternion();
  let warmingCard = null;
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
  let zoomPanel = null;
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

  // A still pointer stays at the same fraction of the glass during a zoom, even
  // across the menu/content swap. Fresh pointer input returns to direct aiming.
  let anchored = false;
  function layoutScene(followPanel = false) {
    const half = TAN_HALF_FOV * PANEL_DISTANCE;
    const u = (aim.u * half * viewAspect - panelShift) / (layout.width * panelFit);
    const v = (aim.v * half - panelBaseY) / (layout.height * panelFit);
    const width = innerWidth;
    const height = innerHeight;
    const ratio = width < 760 ? 2 : Math.min(devicePixelRatio, 2);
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
    const gallery = isList(contentId);
    const prefix = gallery ? 'gallery-' : contentId === 'menu' ? '' : 'detail-';
    const wanted = isSkills(contentId) && widePanel ? 'skills-wide' : prefix + (widePanel ? 'wide' : 'tall');
    if (wanted !== layoutName || builtContent !== contentId) buildPanel(wanted);

    // The panel zooms with the lens, then settles (it only ever shrinks relative to the lens) to fill about
    // 90% of the screen height. `fit` converts screen-sized values into the (larger)
    // zoomed viewport's units.
    const halfHeight = TAN_HALF_FOV * PANEL_DISTANCE;
    const fit = height / 2 / rects[1].ry;
    const projects = zoomPanel === 'projects';
    const heightLimit = projects && widePanel ? 0.88 : 0.9;
    const screenFit = Math.min((halfHeight * screenAspect * 2 * 0.92) / layout.width, (halfHeight * 2 * heightLimit) / layout.height);
    // Interpolate the apparent width, so switching grids at 40% doesn't enlarge the glass in one frame.
    const menuLayout = lensWidth >= 280 ? LAYOUTS.wide : LAYOUTS.tall;
    const startFit = menuLayout.width / (layout.width * (zoom?.grow ?? 1));
    panelFit = MathUtils.lerp(startFit, screenFit * fit, blend);
    // The same projected size in every section. The stereo menu also has to fit inside a lens.
    const screenHand = screenAspect > 1 ? 0.85 : 0.5;
    handScale = Math.min(MathUtils.lerp(0.76, 1, blend), screenHand * fit);
    model.scale.setScalar(tune.scale * handScale);
    const nudge = 0.03 * fit * blend;
    const right = projects ? (screenAspect > 1.05 ? 0.08 : 0.054) : zoomPanel === 'skills' ? 0.046 : 0;
    const galleryDrop = screenAspect > 1.05
      ? 0.15 * MathUtils.clamp((1.88 - screenAspect) / 0.18, 0, 1)
      : MathUtils.clamp((screenAspect - 0.4) * 0.56 + 0.045, 0.075, 0.155);
    let drop = projects ? galleryDrop : 0;
    if (screenAspect > 1.05 && zoomPanel === 'skills') drop = 0.08;
    if (screenAspect > 1.05 && zoomPanel === 'contact') drop = 0.055;
    handBase.set(
      HAND.x - 0.024 * (1 - blend) + ((HAND.x * screenAspect / 1.2) * fit - HAND.x) * blend + (nudge + right * fit * blend) * screenAspect,
      HAND.y + (HAND.y * fit - HAND.y) * blend - nudge - drop * fit * blend,
      HAND.z,
    );
    panelBaseY = projects && !widePanel ? Math.min(0.115 * panelFit, Math.max(0, halfHeight * fit * 0.94 - layout.height * panelFit / 2)) * blend : PANEL_Y;
    const shift = projects ? (widePanel ? -0.034 : -0.012) : zoomPanel === 'skills' && widePanel ? -0.085 : 0;
    panelShift = shift * panelFit * blend;
    if (followPanel) {
      aim.u = (u * layout.width * panelFit + panelShift) / (half * viewAspect);
      aim.v = (v * layout.height * panelFit + panelBaseY) / half;
      anchored = aimMode === 'mouse';
    }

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
    if (anchored && aimMode === 'mouse' && pointer.x === x && pointer.y === y) return;
    anchored = false;
    pointer.x = x;
    pointer.y = y;
    pointer.known = true;
    if (!rects.length) return;
    const [a, b] = rects;
    inBridge = false;
    // The whole headset view steers one controller: the middle of the screen (between the lenses) aims
    // at the middle of the panel, and the lenses' outer edges at its sides (the owner's request,
    // 2026-12-02; before, the pointer steered one lens directly and stuck at its edge over the nose).
    const mid = (a.cx + b.cx) / 2;
    const span = Math.max(1, b.cx + b.rx - mid);
    let u = (x - mid) / span;
    let v = -(y - (a.cy + b.cy) / 2) / ((a.ry + b.ry) / 2);
    // Zoomed into the right lens it is the only view that matters, so the ray ends under the pointer.
    // While the lens zooms the two mappings blend by how far it has grown, so the controller can still
    // be aimed mid-zoom (the owner's request, 2026-12-02) without jumping when the zoom starts or ends.
    // Between pointer events the aim follows the panel as the lens zooms.
    const w = zoom ? MathUtils.clamp(zoom.u, 0, 1) : 0;
    if (w > 0) {
      u += ((x - b.cx) / b.rx - u) * w;
      v += (-(y - b.cy) / b.ry - v) * w;
    }
    aim.u = MathUtils.clamp(u, -1.15, 1.15);
    aim.v = MathUtils.clamp(v, -1.15, 1.15);
  }

  function aimAtItem(item) {
    aim.u = (item.rect.x * panelFit + panelShift) / (TAN_HALF_FOV * PANEL_DISTANCE * viewAspect);
    aim.v = (item.rect.y * panelFit + panelBaseY) / (TAN_HALF_FOV * PANEL_DISTANCE);
  }

  const cardEye = new Vector3();
  const cardPoint = new Vector3();
  function itemAt(x, y) {
    if (ct) {
      // Intersect the pointer with the moving card in its own coordinates. Its actions
      // share the same local rectangles as the artwork, even while the card tilts.
      inverse.copy(ct.flip.matrixWorld).invert();
      cardEye.set(0, 0, 0).applyMatrix4(inverse);
      cardPoint.copy(aimPoint).applyMatrix4(inverse).sub(cardEye);
      const t = Math.abs(cardPoint.z) < 1e-6 ? 0 : -cardEye.z / cardPoint.z;
      cardPoint.multiplyScalar(t).add(cardEye);
      if (t > 0 && Math.abs(cardPoint.x) <= ct.geo.card.w / 2 && Math.abs(cardPoint.y) <= ct.geo.card.h / 2) {
        const action = !cardFlipped && cardFlip < 0.1 && items.find(item => item.kind === 'tile'
          && Math.abs(cardPoint.x - item.base.x) <= item.rect.w / 2
          && Math.abs(cardPoint.y - item.base.y) <= item.rect.h / 2);
        return action || items.find(item => item.kind === 'card');
      }
    }
    const pad = 0.014;
    return items.find(({ rect, kind, disabled, pop, hitPad = pad }) => kind !== 'card' && kind !== 'tile'
      && !disabled && pop > 0.3 && Math.abs(x - rect.x) <= rect.w / 2 + hitPad && Math.abs(y - rect.y) <= rect.h / 2 + hitPad) ?? null;
  }

  // Swap the panel between the Projects list and one project's pages. The glass stays; the words fade in.
  function openContent(id) {
    if (isSkills(id) && isProject(contentId)) skillHold = true;
    applyContent(id, { fade: !reducedMotion.matches });
    hovered = null;
    pressedItem = null;
    pressTarget = 0;
    focusedItem = null;
    // Build the new items' rectangles first: focusing a button aims the ray at its rectangle.
    if (running) layoutScene();
    if (aimMode === 'keyboard') {
      ((isProject(contentId) && items.find(item => item.id === 'next'))
        || (isTimeline(contentId) && items.find(item => item.entry === entryId))
        || (isSkills(contentId) && items.find(item => sameSelection(itemSelection(item), skillSel)))
        || items[0])?.button.focus({ preventScroll: true });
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

  // A link button: a download saves the file, anything else opens in a new tab.
  function openLink(item) {
    if (item.download) {
      const anchor = document.createElement('a');
      anchor.href = item.url;
      anchor.download = item.download;
      anchor.click();
    } else {
      window.open(item.url, '_blank', 'noopener');
    }
  }

  function select(item) {
    if (stopping || !running || item.disabled) return;
    if (isSheet(contentId) && item.kind === 'link') {
      openLink(item);
      return;
    }
    if (isSheet(contentId) && item.id === 'back' && returnTo) {
      openContent(returnTo);
      return;
    }
    if (isContact(contentId) && item.kind !== 'back') {
      if (item.kind === 'field') focusField(item.element, aimMode !== 'keyboard');
      else if (item.kind === 'send') sendMessage();
      else if (item.kind === 'card') {
        cardFlipped = !cardFlipped;
        item.button.setAttribute('aria-label', cardFlipped ? 'Flip back to contact links' : item.label);
        for (const tile of items) {
          if (tile.kind === 'tile') tile.button.hidden = tile.disabled = cardFlipped;
        }
        pageStatus.textContent = cardFlipped
          ? `The card's back: a QR code for ${CONTACT.qr.text}.`
          : `The card's front: ${CONTACT.name}, ${CONTACT.role.replaceAll('·', ',')}.`;
      } else if (item.kind === 'tile') {
        if (item.copy) copyEmail();
        else if (item.panel) {
          // Resume: its own panel, zoomed in already; Back, Escape and scroll-up come back here.
          returnTo = contentId; // set first: the Resume page's Back pill names Contact
          openContent(item.panel);
        } else openLink(item);
      }
      return;
    }
    if (isSkills(contentId) && item.kind === 'skill') {
      selectSkill(itemSelection(item));
      return;
    }
    if (isSkills(contentId) && item.kind === 'work') {
      const sel = itemSelection(item);
      // On touch there is no pointing without tapping, so the first tap only lights the project's skills.
      if (aimMode === 'touch' && !sameSelection(sel, skillSel)) {
        selectSkill(sel);
        return;
      }
      selectSkill(sel);
      returnTo = contentId; // set first: the project's Back pill names Skills
      openContent(item.target);
      return;
    }
    if (isTimeline(contentId) && item.kind === 'node') {
      selectEntry(item.entry);
      return;
    }
    if (isTimeline(contentId) && item.kind === 'goto') {
      if (!item.target) return;
      returnTo = contentId; // set first: the project's Back pill names the timeline
      openContent(item.target);
      return;
    }
    if (isProject(contentId)) {
      // Inside a project the arrows turn pages and Back returns to the list (or the timeline) it came
      // from; none of it leaves the headset.
      if (item.kind === 'link') openLink(item);
      else if (item.id === 'next') turnPage(1);
      else if (item.id === 'prev') turnPage(-1);
      else if (item.id === 'back' && backTarget()) openContent(backTarget());
      // A page with nowhere to go back to (Resume) zooms out to the menu, like a list's Back pill.
      else if (item.id === 'back') document.dispatchEvent(new CustomEvent('portfolio:menu-select', { detail: { id: 'back' } }));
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
      if (touch.grab) {
        if (!touch.moved) return;
        rayTarget = 1;
        setAimFromPointer(event.clientX, event.clientY);
        updateHover();
        dragSheet(touch.grab);
        return;
      }
      if (touch.aiming) setAimFromPointer(event.clientX, event.clientY);
      return;
    }
    aimMode = 'mouse';
    rayTarget = 1;
    skillHold = false;
    setAimFromPointer(event.clientX, event.clientY);
    if (sheetDrag && sheetDrag.id === event.pointerId) {
      // A release outside the window never arrives; the buttons say whether it is still held.
      if (!(event.buttons & 1)) {
        endSheetDrag();
        return;
      }
      if (Math.abs(event.clientY - sheetDrag.y) > 2) sheetDrag.moved = true;
      updateHover();
      dragSheet(sheetDrag);
    }
  }

  function endSheetDrag() {
    if (!sheetDrag) return;
    sheetDrag = null;
    pressedItem = null;
    press(false);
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
      // A finger on the resume page (not on a button) grabs it: dragging scrolls, nothing aims or leaves.
      updateHover();
      if (overSheet() && !itemAt(hit.x, hit.y)) {
        touch.grab = { hitY: hit.y, start: sheetTarget };
        document.documentElement.dataset.vrGrab = '1'; // headset-view's flick-to-leave skips this touch
        return;
      }
      touch.timer = setTimeout(beginTouchAim, 140);
      return;
    }
    if (event.button !== 0) return;
    aimMode = 'mouse';
    rayTarget = 1;
    setAimFromPointer(event.clientX, event.clientY);
    updateHover();
    // Pressing on the resume page (not on a button) grabs it: the trigger squeezes and dragging scrolls.
    if (!hovered && overSheet()) {
      sheetDrag = { id: event.pointerId, hitY: hit.y, start: sheetTarget, y: event.clientY, moved: false };
      pressedItem = null;
      press(true);
      return;
    }
    pressedItem = hovered;
    press(true);
  }

  function onPointerUp(event) {
    if (event.pointerType === 'touch') {
      if (!touch || touch.id !== event.pointerId) return;
      clearTimeout(touch.timer);
      const { aiming, moved, flick, start, x, y, grab } = touch;
      touch = null;
      endTouchAim();
      if (stopping) return;
      if (moved || flick || event.timeStamp - start > TAP_MS) {
        // End of a hold-and-drag (or a flick, a long press, a grab of the resume): the ray fades,
        // nothing is selected.
        if (aiming || grab) rayTarget = 0;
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
    if (sheetDrag) {
      endSheetDrag();
      updateHover();
      return;
    }
    const item = pressedItem;
    pressedItem = null;
    press(false);
    updateHover();
    if (item && item === hovered) select(item);
  }

  function onPointerCancel(event) {
    if (event.pointerType !== 'touch') {
      sheetDrag = null;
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
    sheetDrag = null;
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
    if (item.kind === 'node') selectEntry(item.entry);
    if (item.kind === 'skill' || item.kind === 'work') selectSkill(itemSelection(item));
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
    if (event.target instanceof HTMLElement && event.target.matches('textarea, input')) return; // typing
    const index = items.findIndex(entry => entry.button === event.target);
    if (index < 0) return;
    if (isSkills(contentId) && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      const next = items[index].kind === 'back'
        ? (event.key === 'ArrowUp' || event.key === 'ArrowLeft'
          ? items.find(item => sameSelection(itemSelection(item), skillSel)) ?? items.find(item => item.kind === 'skill')
          : null)
        : skillKey(items[index], event.key);
      // Up from the first skill (or the top row of projects) falls through to the global "leave".
      if (!next && event.key === 'ArrowUp' && items[index].kind !== 'back') return;
      event.preventDefault();
      next?.button.focus({ preventScroll: true });
      return;
    }
    if (isTimeline(contentId) && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
      event.preventDefault();
      stepEntry(event.key === 'ArrowRight' ? 1 : -1);
      return;
    }
    if (isTimeline(contentId) && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      const current = items[index];
      const gotos = items.filter(item => item.kind === 'goto' && !item.disabled);
      if (event.key === 'ArrowUp' && current.kind === 'node') return; // leaves, like the grid's top row
      event.preventDefault();
      if (event.key === 'ArrowDown' && current.kind === 'node') gotos[0]?.button.focus({ preventScroll: true });
      else if (event.key === 'ArrowUp') items.find(item => item.entry === entryId)?.button.focus({ preventScroll: true });
      return;
    }
    if (isProject(contentId) && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
      // Inside a project, Left and Right turn pages (the buttons are only a few, reached with Tab).
      event.preventDefault();
      turnPage(event.key === 'ArrowRight' ? 1 : -1);
      return;
    }
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: layout.columns, ArrowUp: -layout.columns }[event.key];
    if (!step) return;
    let next = items[index + step];
    if (ct && cardFlipped && next?.kind === 'tile') {
      next = items.find(item => item.kind === (step > 0 ? 'back' : 'card'));
    }
    if (!next) return; // let ArrowUp on the top row fall through to the global "leave" shortcut
    event.preventDefault();
    next.button.focus({ preventScroll: true });
  };

  const onPageKey = event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target instanceof Node && menu.contains(event.target)) return; // the hidden buttons handle their own arrow keys
    if (isTimeline(contentId) && running && !stopping && (event.key === 'ArrowRight' || event.key === 'ArrowLeft')) {
      event.preventDefault();
      stepEntry(event.key === 'ArrowRight' ? 1 : -1);
      return;
    }
    if (!isPaged()) return;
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
    // Intersect the viewing ray with the panel. A moving hand must not shift the hit.
    eye.set(0, 0, 0).applyMatrix4(inverse);
    local.copy(aimPoint).applyMatrix4(inverse);
    const travel = eye.z - local.z;
    const along = Math.abs(travel) < 1e-6 ? 0 : eye.z / travel;
    hit.set(
      eye.x + (local.x - eye.x) * along,
      eye.y + (local.y - eye.y) * along,
      0,
    );
    // The nose bridge between the lenses only moves the ray; it never hovers or selects.
    const idleTouch = aimMode === 'touch' && !touch?.aiming && rayTarget === 0;
    hovered = idleTouch || (inBridge && aimMode !== 'keyboard') ? null : itemAt(hit.x, hit.y);
    // On the Experience timeline the ray bends onto the last logo it touched and stays there until the
    // aim reaches another button or moves well away (the owner's request, 2026-12-03).
    const snapping = tl && aimMode !== 'keyboard' && !idleTouch && !inBridge && (!zoom || zoom.u >= 1);
    if (snapping && hovered?.kind === 'node') snapItem = hovered;
    else if (snapping && !hovered && snapItem && items.includes(snapItem)
      && Math.hypot(hit.x - snapItem.rect.x, hit.y - snapItem.rect.y) < SNAP_RELEASE) hovered = snapItem;
    else snapItem = null;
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
    hand.position.set(
      handBase.x + 0.35 * slide + Math.sin(time * 0.89) * 0.004 * sway * handScale,
      handBase.y - 0.32 * slide + Math.sin(time * 1.42) * 0.007 * sway * handScale,
      handBase.z + 0.1 * slide + Math.cos(time * 1.1) * 0.003 * sway * handScale,
    );
    updateTip();
    updateHover();
    const candidate = zoom?.u === 1 && hovered?.kind === 'preview' ? hovered.id : null;
    if (candidate && candidate !== warmingCard) {
      idle(() => {
        if (hovered?.id === candidate && isList(contentId) && zoom?.u === 1) {
          prepareProject(candidate, layout.width > 1 ? 'detail-wide' : 'detail-tall');
        }
      });
    }
    warmingCard = candidate;
    // No choosing while the panel zooms (the ray sweeps across it without the visitor moving).
    // Pointing at a timeline logo (for a moment), a skill or a project card chooses it.
    const dwells = (tl && hovered?.kind === 'node') || (sk && !skillHold && (hovered?.kind === 'skill' || hovered?.kind === 'work'));
    if (dwells && aimMode === 'mouse' && (!zoom || zoom.u >= 1)) {
      if (dwellItem !== hovered) {
        dwellItem = hovered;
        dwell = 0;
      }
      dwell += dt;
      // A timeline logo waits a moment (the ray sweeps across the line); Skills lights up at once (the
      // owner's request).
      if (hovered.kind !== 'node' || dwell > 0.14) {
        if (hovered.kind === 'node') selectEntry(hovered.entry);
        else selectSkill(itemSelection(hovered));
      }
    } else {
      dwellItem = null;
    }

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

    // The timeline: the line draws itself on (a shader uniform), logos pop in as it reaches them, the
    // intro and card fade in behind it; a new card slides up into place; photos drop in one by one.
    let cardShow = 1;
    if (tl) {
      if (reveal < REVEAL_END && presence > 0.5) reveal = reducedMotion.matches ? REVEAL_END : Math.min(REVEAL_END, reveal + dt / 1.9);
      const along = tl.geo.start + reveal * tl.geo.length;
      tl.uniforms.reveal.value = tl.geo.axis === 'x' ? along / layout.width : along / layout.height;
      tl.lines.material.opacity = presence;
      tl.highlight.material.opacity = presence;
      cardFade = reducedMotion.matches ? 1 : Math.min(1, cardFade + dt / 0.36);
      const appear = MathUtils.clamp((reveal - 0.3) / 0.3, 0, 1);
      const eased = 1 - (1 - cardFade) ** 3;
      cardShow = appear * eased;
      tl.cardOffset = -0.022 * (1 - eased);
      tl.card.material.opacity = presence * cardShow;
      tl.card.position.y = tl.cardBaseY + tl.cardOffset;
      tl.photoClock += dt;
      tl.prints.forEach((mesh, i) => {
        const k = reducedMotion.matches ? 1 : MathUtils.clamp((tl.photoClock - 0.08 - i * 0.09) / 0.4, 0, 1);
        const drop = 1 - (1 - k) ** 3;
        mesh.material.opacity = presence * appear * drop;
        mesh.position.y = mesh.userData.baseY + 0.03 * (1 - drop);
      });
      if (tl.intro) {
        const photosShown = tl.prints.length ? Math.max(...tl.prints.map(mesh => mesh.material.opacity)) / Math.max(presence, 0.001) : 0;
        tl.intro.material.opacity = presence * MathUtils.clamp((reveal + 0.04) / 0.25, 0, 1) * (1 - photosShown);
      }
      const done = reveal >= 1;
      const phase = (time % 2.2) / 2.2;
      for (const pulse of tl.pulses) {
        pulse.visible = done && !reducedMotion.matches;
        pulse.scale.setScalar(0.45 + phase * 1.1);
        pulse.material.opacity = presence * (1 - phase) * 0.75;
      }
    }

    // Skills: the threads draw themselves from the skills to the projects (a shader uniform); the rest
    // fades in with the panel.
    if (sk) {
      if (skillReveal < 1 && presence > 0.5) skillReveal = reducedMotion.matches ? 1 : Math.min(1, skillReveal + dt / 0.9);
      const { geo } = sk;
      const from = geo.mirror ? 1 - geo.port / layout.width : geo.port / layout.width;
      const to = geo.mirror ? 1 - (geo.projects.x + geo.projects.w - 0.03) / layout.width : (geo.projects.x + 0.03) / layout.width;
      sk.uniforms.reveal.value = skillReveal >= 1 ? 1.05 : from + (to - from) * (1 - (1 - skillReveal) ** 2);
      const shown = presence * (1 - (1 - pageFade) ** 3);
      for (const mesh of [sk.back, sk.threads, sk.lit, sk.cards, sk.overlay]) mesh.material.opacity = shown;
      sk.chip.material.opacity = shown * MathUtils.clamp(skillReveal * 1.5, 0, 1);
    }

    // Panel + buttons
    // Keep settled type still on the pixel grid. The controller continues to move.
    const calm = zoom ? 1 - zoom.u : 1;
    panelGroup.rotation.y = -aim.u * 0.035 * calm;
    panelGroup.rotation.x = aim.v * 0.025 * calm;
    panelGroup.position.y = panelBaseY;

    panelGroup.position.x = panelShift;
    panelGroup.scale.setScalar(panelFit * (0.94 + 0.06 * presence));
    for (const item of items) {
      const goal = hovered === item ? 1 : 0;
      item.hover += (goal - item.hover) * (1 - Math.exp(-dt * 16));
      const pressed = hovered === item ? pressValue : 0;
      // A link lights up in place over its painted button; lifting or scaling it would show two boxes.
      const lift = item.flat ? 0 : item.hover * 0.045 - pressed * 0.025;
      let scale = item.flat ? 1 : 1 + item.hover * 0.045 - pressed * 0.05;
      let shown = itemFade;
      if (item.kind === 'node') {
        // Each logo pops in (a small overshoot) as the line reaches it.
        const k = reducedMotion.matches ? 1 : MathUtils.clamp((reveal - item.t + 0.01) / 0.07, 0, 1);
        const c = 1.9;
        item.pop = k <= 0 ? 0 : 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2;
        scale *= item.pop;
        shown *= Math.min(1, k * 2.5);
      }
      const offset = item.kind === 'goto' && tl ? tl.cardOffset : 0;
      if (item.kind === 'goto') shown *= cardShow;
      for (const mesh of [item.idle, item.glow]) {
        mesh.position.set(item.base.x, item.base.y + offset, item.base.z + lift);
        mesh.scale.setScalar(Math.max(0.001, scale));
      }
      // A lifted logo would show its resting copy beside it, so that one fades out under it.
      item.idle.material.opacity = presence * shown * (item.kind === 'node' ? 1 - item.hover : 1);
      item.glow.material.opacity = presence * shown * item.hover;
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

    if (sheet?.mesh) {
      // The sheet eases to where the wheel sent it; only its texture offset moves.
      // A grabbed page follows the aim exactly; a wheel or key step eases.
      const grabbed = sheetDrag?.moved || (touch?.grab && touch.moved);
      sheetScroll += (sheetTarget - sheetScroll) * (reducedMotion.matches || grabbed ? 1 : 1 - Math.exp(-dt * 12));
      if (Math.abs(sheetTarget - sheetScroll) < 0.0005) sheetScroll = sheetTarget;
      sheet.map.offset.y = (1 - sheet.repeat) * (1 - sheetScroll);
      const eased = 1 - (1 - pageFade) ** 3;
      sheet.mesh.material.opacity = presence * eased;
      if (sheet.thumb) {
        const { view } = sheet.geo;
        const top = layout.height / 2 - view.y;
        const thumbHeight = view.h * sheet.repeat;
        sheet.thumb.position.y = top - thumbHeight / 2 - (view.h - thumbHeight) * sheetScroll;
        sheet.thumb.material.opacity = presence * eased * sheet.thumb.userData.opacity;
        sheet.track.material.opacity = presence * eased * sheet.track.userData.opacity;
      }
    }

    // Contact: the opener types itself in, the card rises in and then follows the aim and turns over; the
    // fields and status line repaint only when what they show changed.
    if (ct) {
      const settled = !zoom || zoom.u >= 1;
      if (typed < CONTACT.opener.length && pageFade >= 1 && settled) typed = Math.min(CONTACT.opener.length, typed + dt * 32);
      if (cardRise < 1 && pageFade >= 1) cardRise = Math.min(1, cardRise + dt / 0.8);
      if (contactStatus && time - contactStatus.time > contactStatus.hold + 0.5) contactStatus = null;
      syncContactFields();
      const shown = presence * (1 - (1 - pageFade) ** 3);
      ct.message.material.opacity = shown;
      ct.reply.material.opacity = shown;
      const age = contactStatus ? time - contactStatus.time : 0;
      ct.status.material.opacity = contactStatus ? shown * Math.min(1, age / 0.15) * MathUtils.clamp(1 - (age - contactStatus.hold) / 0.5, 0, 1) : 0;
      // Pointing at the card tips it toward the controller, a few degrees.
      const cardItem = items.find(item => item.kind === 'card');
      const pointing = (hovered === cardItem || hovered?.kind === 'tile') && aimMode === 'mouse' && settled && !reducedMotion.matches;
      const nx = pointing ? MathUtils.clamp((hit.x - ct.cx) / (ct.geo.card.w / 2), -1, 1) : 0;
      const ny = pointing ? MathUtils.clamp((hit.y - ct.cy) / (ct.geo.card.h / 2), -1, 1) : 0;
      const k = 1 - Math.exp(-dt * 10);
      const wide = layout.width > 1;
      ct.tiltY += ((wide ? 0.265 : 0) + nx * 0.075 - ct.tiltY) * k;
      ct.tiltX += ((wide ? 0.115 : 0) - ny * 0.08 - ct.tiltX) * k;
      const goal = cardFlipped ? 1 : 0;
      cardFlip = reducedMotion.matches ? goal : cardFlip + (goal - cardFlip) * (1 - Math.exp(-dt * 7));
      if (Math.abs(goal - cardFlip) < 0.001) cardFlip = goal;
      // It rises edge-on from below, turning to face the visitor.
      const rise = 1 - (1 - cardRise) ** 3;
      ct.tilt.rotation.set(ct.tiltX + (1 - rise) * 1.35, ct.tiltY, wide ? -0.02 : 0);
      ct.tilt.position.y = ct.cy - (1 - rise) * 0.12;
      ct.tilt.scale.setScalar(1 + (cardItem?.hover ?? 0) * 0.025);
      ct.flip.rotation.y = Math.PI * cardFlip;
      const cardShown = shown * Math.min(1, cardRise * 3);
      ct.shadow.material.opacity = cardShown * Math.abs(Math.cos(Math.PI * cardFlip));
      for (const rim of ct.rims) rim.material.opacity = cardShown;
      ct.front.material.opacity = cardShown;
      ct.back.material.opacity = cardShown;
    }

    // Ray + cursor dot
    rayVisible += (rayTarget - rayVisible) * (1 - Math.exp(-dt * 14));
    const visible = presence * rayVisible;
    rayMaterial.opacity = 0.9 * visible;
    cursor.material.opacity = visible;
    ray.visible = visible > 0.01;
    // Over a logo the ray ends on its glow; the cursor ring would cover the logo.
    cursor.visible = ray.visible && hovered?.kind !== 'node';
    if (ray.visible) {
      panelGroup.updateMatrixWorld(true);
      const snapped = snapItem !== null && hovered === snapItem;
      // `end` is where the straight ray (the controller's own aim) meets the panel. Bent, the ray
      // leaves along that line and curves onto the logo it holds.
      end.copy(hit).applyMatrix4(panelGroup.matrixWorld);
      if (snapped) snapEnd.set(snapItem.rect.x, snapItem.rect.y, 0).applyMatrix4(panelGroup.matrixWorld);
      if (!tl) bendAmount = 0;
      const bendGoal = snapped ? 1 : 0;
      bendAmount = reducedMotion.matches ? bendGoal : bendAmount + (bendGoal - bendAmount) * (1 - Math.exp(-dt * 18));
      if (bendAmount < 0.002) bendAmount = 0;
      curveEnd.copy(end).lerp(snapEnd, bendAmount);
      const length = Math.max(0.001, tip.distanceTo(curveEnd));
      ray.position.copy(tip);
      ray.lookAt(curveEnd);
      ray.scale.set(1, 1, length);
      // The curve's control point P1 sits on the straight ray, so the ray leaves the controller the way it
      // points. A quadratic curve's middle is 0.5 * (P1 - (start + end) / 2) off the straight line; that
      // offset goes to the shader in the ray's own space (its length axis is scaled to 0..1).
      if (bendAmount > 0) {
        rayControl.copy(tip).lerp(end, 0.55);
        rayBend.value.copy(tip).add(curveEnd).multiplyScalar(0.5);
        rayBend.value.subVectors(rayControl, rayBend.value).multiplyScalar(1.125);
        rayBend.value.applyQuaternion(rayInverse.copy(ray.quaternion).invert());
        rayBend.value.z /= length;
      } else {
        rayBend.value.set(0, 0, 0);
      }
      cursor.position.copy(hit);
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
    sheetDrag = null;
    delete document.documentElement.dataset.vrGrab;
    const resolve = stopResolve;
    stopResolve = null;
    resolve?.();
    if (!programsKept && !lost) idle(() => { if (!running && !lost) keepPrograms(); });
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
  await Promise.all([renderer.compileAsync(scene, leftEye), renderer.compileAsync(maskScene, maskCamera)]);
  idle(warmUp);
  addEventListener('resize', () => idle(warmUp));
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
        if (!warmed) renderer.compile(scene, leftEye);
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
      anchored = false;
      aim.u = DEFAULT_AIM.u;
      aim.v = DEFAULT_AIM.v;
      aimMode = 'mouse';
      // Touch screens only show the ray while the finger is held.
      rayTarget = matchMedia('(hover: none)').matches ? 0 : 1;
      if (pointer.known && rayTarget) {
        setAimFromPointer(pointer.x, pointer.y);
        // A click on the entry pill is below the lenses. Start on Projects until the mouse moves.
        if (layout === LAYOUTS.wide && Math.abs(aim.v) > 0.9) aimAtItem(items[0]);
      }
      addListeners();
      frameId = requestAnimationFrame(frame);
    },
    // Swap what the panel says (e.g. 'menu' <-> 'projects') while it keeps running.
    setContent(id) {
      if (id === contentId || !CONTENT[id]) return;
      // The zoom keeps asking for its list (or the timeline); that must not pull a visitor out of a
      // project's pages.
      if ((isList(id) || isTimeline(id) || isSkills(id)) && isProject(contentId)) return;
      // Nor out of the resume opened from Contact back into Contact.
      if (id === returnTo && isSheet(contentId)) return;
      applyContent(id);
      hovered = null;
      focusedItem = null;
      pressedItem = null;
      pressTarget = 0;
      if (running) layoutScene(true);
    },
    // Escape, scroll up (on a project's first page) and a downward flick call this first: inside a project it goes back to the list
    // (or the timeline) it came from and returns true; anywhere else it does nothing and returns false.
    stepBack() {
      const child = isProject(contentId) || (isSheet(contentId) && returnTo);
      if (!running || stopping || !child || !backTarget()) return false;
      openContent(backTarget());
      return true;
    },
    // A scroll inside a project or the Projects list turns its pages (down = next, up = previous).
    // Returns false when it does nothing here: in the main menu, or scrolling up on the first page
    // (from a project that steps back to the list, from the list it zooms back out).
    scrollPage(step) {
      if (!running || stopping) return false;
      if (isSheet(contentId)) return scrollSheet(step);
      if (!isPaged() || !(isProject(contentId) || isList(contentId))) return false;
      if (step < 0 && pageIndex === 0) return false;
      turnPage(step);
      return true;
    },
    // Up / Down (and Page Up / Down) on the resume scroll its sheet; false anywhere else, or at the top
    // going up, so the usual keys keep working.
    scrollSheet(step) {
      if (!running || stopping || !isSheet(contentId)) return false;
      return scrollSheet(step);
    },
    // Follow the Projects zoom of the artwork: the panel and controller zoom with the right lens.
    setZoom(state, section) {
      zoom = state;
      zoomPanel = state ? section : null;
      if (!running) return;
      layoutScene(true);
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
