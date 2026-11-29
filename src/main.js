import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DampedTransform } from './dampedTransform.js';

const EAR_BEND = 1.3;

// Damping values based on the DampedTransform constraints on Assets/Prefabs/Player.prefab
const CONSTRAINTS = [
  // trunk: HEAD -> Bone -> Bone.001 -> Bone.002
  { bone: 'Bone', source: 'HEAD', dampPosition: 0.1, dampRotation: 0.7 },
  { bone: 'Bone001', source: 'Bone', dampPosition: 0.3, dampRotation: 0.6 },
  { bone: 'Bone002', source: 'Bone001', dampPosition: 0.3, dampRotation: 0.8 },
  // ears
  // (Unity uses 0.4 / 0.7; ears are softer + bend more here, tweak `bend` for more or less)
  { bone: 'LEFT_EAR', source: 'HEAD', dampPosition: 0.5, dampRotation: 0.78, bend: EAR_BEND },
  { bone: 'LEFT_EAR001', source: 'LEFT_EAR', dampPosition: 0.5, dampRotation: 0.8, bend: EAR_BEND },
  { bone: 'RIGHT_EAR', source: 'HEAD', dampPosition: 0.5, dampRotation: 0.78, bend: EAR_BEND },
  { bone: 'RIGHT_EAR001', source: 'RIGHT_EAR', dampPosition: 0.5, dampRotation: 0.8, bend: EAR_BEND },
];

// Unity material colours (Assets/Characters/ElephantCharacter/Materials)
const COLORS = {
  'Fabric Light': [0.6235, 0.7451, 0.8157],
  'Fabric Dark': [0.2941, 0.3451, 0.4157],
  string: [0, 0, 0],
  Button: [0, 0, 0],
};

const canvas = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);

scene.add(new THREE.HemisphereLight(0xffffff, 0xcdb89c, 2.2));
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(2, 3, 4);
scene.add(key);
const rim = new THREE.DirectionalLight(0xffe6cc, 1.2);
rim.position.set(-3, 2, -3);
scene.add(rim);

const pointer = new THREE.Vector2();
window.addEventListener('pointermove', (e) => {
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
});
document.addEventListener('pointerleave', () => pointer.set(0, 0));

let rig = null;
let frameSize = 1;
const frameCenter = new THREE.Vector3();

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // Fit the character's height, and its width on narrow (phone) screens
  const fitH = frameSize / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  const dist = fitH * 1.35 * Math.max(1, 0.9 / camera.aspect);
  camera.position.set(frameCenter.x, frameCenter.y, frameCenter.z + dist);
  camera.lookAt(frameCenter);
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);

const normalMap = new THREE.TextureLoader().load('/models/wool_normal.jpg');
normalMap.wrapS = normalMap.wrapT = THREE.RepeatWrapping;

new GLTFLoader().load('/models/elephant.glb', (gltf) => {
  const model = gltf.scene;
  scene.add(model);

  model.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false; // skinned bounds don't follow the bones
    const mats = [].concat(o.material).map((m) => {
      const base = m.name.replace(/\.\d+$/, '');
      const c = COLORS[base] ?? [1, 1, 1];
      const fabric = base.startsWith('Fabric');
      return new THREE.MeshStandardMaterial({
        name: m.name,
        color: new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace),
        roughness: fabric ? 0.75 : 0.35,
        metalness: 0,
        normalMap: fabric ? normalMap : null,
      });
    });
    o.material = Array.isArray(o.material) ? mats : mats[0];
  });

  const bone = (name) => model.getObjectByName(name);
  const head = bone('HEAD');
  const body = bone('BODY');

  // Frame the whole character in the centre of the screen
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  box.getCenter(frameCenter);
  frameSize = Math.max(box.max.y - box.min.y, (box.max.x - box.min.x) * 0.6);
  resize();

  // Centre of the face (between the ears), stored in head-bone space so it follows the head
  const earMid = bone('LEFT_EAR').getWorldPosition(new THREE.Vector3())
    .add(bone('RIGHT_EAR').getWorldPosition(new THREE.Vector3()))
    .multiplyScalar(0.5);

  rig = {
    head,
    body,
    faceLocal: head.worldToLocal(earMid),
    headRest: head.quaternion.clone(),
    bodyRest: body.quaternion.clone(),
    constraints: CONSTRAINTS.map((c) => new DampedTransform(bone(c.bone), bone(c.source), c)),
  };
});

// Smoothed look angles (like AvatarFollower lerping toward the headset)
let yaw = 0;
let pitch = 0;
let bodyYaw = 0;
const _face = new THREE.Vector3();
const qLook = new THREE.Quaternion();
const euler = new THREE.Euler(0, 0, 0, 'YXZ');
const clock = new THREE.Clock();

function tick() {
  const dt = Math.max(Math.min(clock.getDelta(), 1 / 30), 1 / 240);

  if (rig) {
    // Where the face is on screen, and how far the cursor is from it (in half-screen-heights)
    _face.copy(rig.faceLocal);
    rig.head.localToWorld(_face).project(camera);
    const dx = (pointer.x - _face.x) * camera.aspect;
    const dy = pointer.y - _face.y;
    const dist = Math.hypot(dx, dy);

    // Far away: the original gentle mapping. Close to the face: much more sensitive,
    // so small cursor moves around the head swing it a lot.
    const near = 1 - THREE.MathUtils.smoothstep(dist, 0.35, 1.3);
    const farYaw = pointer.x * 0.8;
    const farPitch = -pointer.y * 0.45;
    const nearYaw = THREE.MathUtils.clamp(dx / 0.4, -1, 1) * 1.1;
    const nearPitch = THREE.MathUtils.clamp(-dy / 0.4, -1, 1) * 0.7;
    const targetYaw = THREE.MathUtils.lerp(farYaw, nearYaw, near);
    const targetPitch = THREE.MathUtils.lerp(farPitch, nearPitch, near);

    const ease = 1 - Math.exp(-dt * 6);
    yaw += (targetYaw - yaw) * ease;
    pitch += (targetPitch - pitch) * ease;
    bodyYaw += (yaw * 0.3 - bodyYaw) * (1 - Math.exp(-dt * 2));

    // Body turns a little, the head does the rest (rotations applied in world space)
    setWorldRotation(rig.body, rig.bodyRest, euler.set(0, bodyYaw, 0));
    rig.body.updateMatrixWorld(true);
    setWorldRotation(rig.head, rig.headRest, euler.set(pitch, yaw - bodyYaw, 0));
    rig.head.updateMatrixWorld(true);

    // Ears + trunk trail behind, parent to child
    for (const c of rig.constraints) c.update(dt);
  }

  renderer.render(scene, camera);
  requestAnimationFrame(tick);
}

// Apply an extra rotation (expressed in the bone's parent space axes as world yaw/pitch) on top of the rest pose
const _pw = new THREE.Quaternion();
const _restWorld = new THREE.Quaternion();
function setWorldRotation(boneObj, rest, e) {
  boneObj.parent.getWorldQuaternion(_pw);
  _restWorld.copy(_pw).multiply(rest);
  qLook.setFromEuler(e);
  // desired world = look * restWorld  ->  local = parentWorld^-1 * desired
  boneObj.quaternion.copy(_pw.invert().multiply(qLook.multiply(_restWorld)));
}

requestAnimationFrame(tick);
