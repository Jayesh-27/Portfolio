import { AmbientLight, DirectionalLight, OrthographicCamera, Scene, WebGLRenderer } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export async function createQuestRenderer() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return null;
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  let model;
  try {
    model = (await new GLTFLoader().loadAsync('/models/quest-3.glb')).scene;
  } catch (error) {
    renderer.dispose();
    throw error;
  }
  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 150);
  camera.position.z = 60;
  scene.add(model, new AmbientLight(0xf0f3ff, 1.05));
  const key = new DirectionalLight(0xfff5e7, 2.2);
  key.position.set(-3, 5, 5);
  const rim = new DirectionalLight(0xa7c9ff, 2.15);
  rim.position.set(2, 3, -4);
  scene.add(key, rim);

  let viewportWidth = 0;
  let viewportHeight = 0;

  function draw(width, height, { x, y, size, turn = 0, roll = 0 }) {
    if (width !== viewportWidth || height !== viewportHeight) {
      viewportWidth = width;
      viewportHeight = height;
      camera.left = -width / 200;
      camera.right = width / 200;
      camera.top = height / 200;
      camera.bottom = -height / 200;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    }
    model.position.set((x - width / 2) / 100, (height / 2 - y) / 100, 0);
    model.scale.setScalar(size / 296);
    // Roll in screen space, matching the CSS rotation of the idle canvas.
    model.rotation.set(-.22 * (1 - turn), .68 + (Math.PI - .68) * turn, roll, 'ZYX');
    renderer.render(scene, camera);
  }

  return { canvas, draw };
}
