// Draws the 3D characters: one small WebGL canvas holds a cell for each character on screen, and the heist
// draws those cells like any other picture. Everything here is seen from the game's own 2:1 camera.
import {
  BackSide,
  FrontSide,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  SkinnedMesh,
  Vector2,
  WebGLRenderer,
  type Bone,
  type BufferGeometry,
} from 'three';
import { CanvasSource, Rectangle, Texture } from 'pixi.js';
import { buildCat } from './cats';
import { buildGuard } from './guards';
import { GROW, type Kit } from './kit';
import { applyPose, Pose, poseFor, type Move } from './pose';
import { follow, type Follow, newFollow } from './follow';
import { Rig } from './rig';

export type ModelName =
  | 'leo'
  | 'luna'
  | 'mittens'
  | 'sammy'
  | 'prof'
  | 'nightclaw'
  | 'watch'
  | 'sleepy'
  | 'captain'
  | 'sniffer'
  | 'robo';

/** A cell's size in the model's units, and where the character's feet are in it. */
const CELL = 140;
const FOOT_X = 70;
const FOOT_Y = 106;
/** The picture `pose3d` gives: its size, and the point between the feet, in game pixels. */
export const FIGURE = { size: CELL * GROW, x: FOOT_X * GROW, y: FOOT_Y * GROW };
const COLS = 4;
const ELEV = Math.PI / 6; // the 2:1 isometric angle
/** How tall each one stands on screen, in game pixels (for the marks over their heads). */
const TALL: Record<ModelName, number> = {
  leo: 62,
  luna: 62,
  mittens: 62,
  sammy: 62,
  prof: 62,
  nightclaw: 72,
  watch: 60,
  sleepy: 60,
  captain: 68,
  sniffer: 42,
  robo: 76,
};

const VERTEX = `
attribute vec3 color;
attribute vec3 finish;
varying vec3 vColor;
varying vec2 vFinish;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vRest;
uniform float ink;
uniform vec2 px;
#include <skinning_pars_vertex>
void main() {
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vNormal = normalize(normalMatrix * objectNormal);
  vec4 mv = modelViewMatrix * vec4(transformed, 1.0);
  vView = mv.xyz;
  gl_Position = projectionMatrix * mv;
  // The ink line: the same shape pushed out by a set number of pixels, seen from behind.
  if (ink > 0.0) {
    gl_Position.xy += normalize(vNormal.xy + vec2(1e-5)) * ink * finish.z * px;
    gl_Position.z += finish.z > 0.0 ? 0.0008 : 0.02;
  }
  vColor = color;
  vRest = position;
  vFinish = finish.xy;
}`;
const FRAGMENT = `
varying vec3 vColor;
varying vec2 vFinish;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vRest;
uniform float ink;
uniform vec3 inkColor;
void main() {
  if (ink > 0.0) {
    gl_FragColor = vec4(mix(inkColor, vColor * 0.18, 0.45), 1.0);
    return;
  }
  vec3 n = normalize(vNormal);
  // Light from the top left, falling off gradually into blue-violet shadow, darker toward the floor.
  float l = dot(n, normalize(vec3(-0.5, 0.75, 0.55))) * 0.5 + 0.5;
  float lit = smoothstep(0.22, 0.88, l);
  vec3 shade = vColor * vec3(0.55, 0.54, 0.76);
  vec3 c = mix(shade, vColor * 1.14, lit);
  c *= mix(0.84, 1.0, smoothstep(0.0, 26.0, vRest.y));
  // A little unevenness, as cloth and fur have.
  vec3 q = vRest * vec3(1.6, 0.9, 1.6);
  float weave = sin(q.x * 2.1 + sin(q.y * 1.7)) * sin(q.z * 2.3 + q.y * 0.6) * sin(q.y * 2.9 + q.x);
  c *= 1.0 + weave * 0.07 * (1.0 - vFinish.x);
  // Moonlight along the right edge and lamplight along the left, as in the key art.
  float edge = 1.0 - max(0.0, n.z);
  float rim = smoothstep(0.52, 0.86, edge);
  c += vec3(0.30, 0.46, 1.0) * rim * smoothstep(0.1, 0.8, n.x) * 0.75;
  c += vec3(1.0, 0.72, 0.36) * rim * smoothstep(0.2, 0.9, -n.x) * 0.38;
  // Shiny things catch the light.
  vec3 h = normalize(vec3(-0.35, 0.62, 0.9));
  c += vec3(1.0, 0.97, 0.9) * smoothstep(0.93, 0.985, dot(n, h)) * vFinish.x * 0.75;
  c = mix(c, vColor * 1.06, vFinish.y);
  gl_FragColor = vec4(c, 1.0);
}`;

interface Shape {
  kit: Kit;
  geometry: BufferGeometry;
  rig: Rig;
}
interface Model {
  mesh: SkinnedMesh;
  line: SkinnedMesh;
  bones: Map<string, Bone>;
  rest: Map<string, [number, number, number]>;
}
interface Memory {
  pose: Pose;
  drawn: Pose; // the same with the tail, cape and ears trailing
  from: Pose | null; // the pose being left, while two poses blend
  blend: number;
  move: string;
  yaw: number;
  at: number;
  id: number; // tells one character from another
  busy: number; // when they last did something
  mood: string;
  moodAt: number; // when their mood last changed
  spin: number; // how fast they're turning, in radians a second
  pivot: number; // steps taken turning on the spot
  phase: number; // how far they had walked last time
  loose: Follow;
}

let renderer: WebGLRenderer | null = null;
let failed = false;
const scene = new Scene();
const camera = new OrthographicCamera(-FOOT_X, CELL - FOOT_X, FOOT_Y, FOOT_Y - CELL, -400, 400);
const px = new Vector2();
const INK = [0.05, 0.05, 0.14];
const MOONLIT = [0.26, 0.33, 0.8];
const fill = new ShaderMaterial({
  vertexShader: VERTEX,
  fragmentShader: FRAGMENT,
  uniforms: { ink: { value: 0 }, px: { value: px }, inkColor: { value: INK } },
  side: FrontSide,
});
const outline = new ShaderMaterial({
  vertexShader: VERTEX,
  fragmentShader: FRAGMENT,
  uniforms: { ink: { value: 0.7 }, px: { value: px }, inkColor: { value: INK } },
  side: BackSide,
});

const kits = new Map<ModelName, Shape>();
const pool = new Map<string, Model>();
const memories = new WeakMap<object, Memory>();
let counted = 0;
let shown: Model | null = null;

/** Starts the 3D canvas. False if this device can't (the drawings are used instead). */
export function stageReady(): boolean {
  if (renderer) return true;
  if (failed) return false;
  try {
    renderer = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  } catch {
    failed = true;
    return false;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  renderer.setScissorTest(true);
  camera.position.set(0, Math.sin(ELEV) * 100, Math.cos(ELEV) * 100);
  camera.lookAt(0, 0, 0);
  renderer.domElement.addEventListener('webglcontextlost', (e) => e.preventDefault());
  return true;
}

/** Builds every model ahead of time, so the first heist doesn't stutter. */
export function buildModels(): void {
  if (!stageReady()) return;
  for (const n of Object.keys(TALL) as ModelName[]) shape(n);
}

function shape(name: ModelName): Shape {
  let s = kits.get(name);
  if (!s) {
    const kit = isCat(name) ? buildCat(name) : buildGuard(name);
    s = { kit, geometry: kit.geometry(), rig: new Rig(kit.bones) };
    kits.set(name, s);
  }
  return s;
}
function isCat(n: ModelName): n is 'leo' | 'luna' | 'mittens' | 'sammy' | 'prof' | 'nightclaw' {
  return ['leo', 'luna', 'mittens', 'sammy', 'prof', 'nightclaw'].includes(n);
}

function model(name: ModelName): Model {
  const have = pool.get(name);
  if (have) return have;
  const { kit, geometry } = shape(name);
  const { root, skeleton, byName } = kit.skeleton();
  const mesh = new SkinnedMesh(geometry, fill);
  const line = new SkinnedMesh(geometry, outline);
  mesh.add(root);
  mesh.bind(skeleton, mesh.matrixWorld);
  line.bind(skeleton, mesh.matrixWorld);
  mesh.add(line);
  mesh.frustumCulled = line.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const m: Model = {
    mesh,
    line,
    bones: byName,
    rest: new Map([...byName].map(([n, b]) => [n, [b.position.x, b.position.y, b.position.z]])),
  };
  pool.set(name, m);
  return m;
}

const images = new Map<ModelName, string>();
/** A still picture of a character for the menus (undefined if this device can't draw it). */
export function modelImage(name: ModelName): string | undefined {
  const have = images.get(name);
  if (have) return have;
  const c = document.createElement('canvas');
  c.width = c.height = 320;
  const asleep = name === 'sleepy';
  const move: Move = { id: '', mood: asleep ? '' : 'angry', load: 0.6 };
  if (
    !portrait3d(c, name, {
      yaw: 0.5,
      time: 1,
      move,
      zoom: name === 'sniffer' ? 2.1 : 1.7,
      lookAt: name === 'sniffer' ? 22 : 34,
    })
  )
    return undefined;
  const url = c.toDataURL('image/png');
  images.set(name, url);
  return url;
}

/** How tall a character stands on screen, in game pixels. */
export function tallness(name: ModelName): number {
  return TALL[name] * GROW;
}

/** The size of a model in triangles, for the tests. */
export function triangles(name: ModelName): number {
  return (shape(name).geometry.index?.count ?? 0) / 3;
}

/** Eases a character from move to move and round corners, and returns the pose to draw now. */
function remember(
  who: object,
  name: ModelName,
  facing: number,
  angle: number,
  time: number,
  mv: Move,
): Memory {
  let yaw = facing;
  const target = new Pose();
  let m = memories.get(who);
  const mood = mv.asleep ? 'asleep' : (mv.mood ?? '');
  if (m && m.mood !== mood) {
    m.mood = mood;
    m.moodAt = time;
  }
  poseFor(
    name,
    shape(name).rig,
    { ...mv, since: m && time - m.moodAt, pivot: m?.pivot, turning: m && Math.abs(m.spin) / 3 },
    time,
    target,
  );
  if (!m) {
    m = {
      pose: target,
      drawn: target,
      from: null,
      blend: 1,
      move: mv.id,
      yaw,
      at: time,
      busy: -10,
      id: ++counted,
      mood,
      moodAt: -10,
      spin: 0,
      pivot: 0,
      phase: mv.phase ?? 0,
      loose: newFollow(),
    };
    memories.set(who, m);
    return m;
  }
  if (mv.gait || mv.work) m.busy = time;
  if (mv.vain && time - m.busy > 0.8) {
    // Nothing doing: he turns to show the player his face, by whichever side is nearer.
    yaw = angle + (Math.sin(m.yaw - angle) < 0 ? -0.62 : 0.62);
  }
  const dt = Math.max(0, Math.min(0.1, time - m.at));
  m.at = time;
  if (m.move !== mv.id) {
    m.from = m.pose;
    m.blend = 0;
    m.move = mv.id;
  }
  if (m.from) {
    m.blend = Math.min(1, m.blend + dt / 0.24);
    if (m.blend >= 1) m.from = null;
    else target.blend(m.from, 1 - m.blend * m.blend * (3 - 2 * m.blend));
  }
  m.pose = target;
  const turn = Math.atan2(Math.sin(yaw - m.yaw), Math.cos(yaw - m.yaw));
  const by = turn * (1 - Math.exp(-dt * (yaw === facing ? 11 : 4.5)));
  m.yaw += by;
  if (dt > 0) m.spin += (by / dt - m.spin) * (1 - Math.exp(-dt * 14));
  if (!mv.gait) m.pivot += Math.abs(by) / 0.7;
  const speed = dt > 0 && mv.gait ? Math.max(0, (mv.phase ?? 0) - m.phase) / dt : 0;
  m.phase = mv.phase ?? 0;
  if (mv.gait === 'walk' || mv.gait === 'run') {
    // Leaning into a bend.
    target.add('hips', 0, 0, Math.max(-0.12, Math.min(0.12, -m.spin * 0.018)));
  }
  // The springs go on a copy: the pose kept for blending is the body's own.
  const out = target.copy();
  follow(m.loose, out, speed, m.spin, dt);
  m.drawn = out;
  return m;
}

function show(name: ModelName, pose: Pose, yaw: number): void {
  const m = model(name);
  if (shown && shown !== m) shown.mesh.visible = false;
  shown = m;
  m.mesh.visible = true;
  m.mesh.rotation.y = yaw;
  applyPose(pose, m.bones, m.rest);
  m.mesh.updateMatrixWorld(true);
}

// The heist's cells

interface Order {
  name: ModelName;
  pose: Pose;
  yaw: number;
  moving: boolean;
  id: number;
}
let orders: Order[] = [];
let source: CanvasSource | null = null;
let cells: Texture[] = [];
let res = 0;
let rows = 0;

/** Sets up the canvas for this many characters at this many pixels per game pixel. */
export function openStage(count: number, detail: number): void {
  orders = [];
  if (!stageReady() || !renderer) return;
  const wantRows = Math.max(rows, Math.ceil(count / COLS), 1);
  const wantRes = Math.max(1, Math.min(3, Math.ceil(detail * GROW * 2) / 2));
  if (wantRes === res && wantRows === rows && source) return;
  drawn = '';
  res = wantRes;
  rows = wantRows;
  const w = COLS * CELL * res;
  const h = rows * CELL * res;
  renderer.setSize(w, h, false);
  if (!source) source = new CanvasSource({ resource: renderer.domElement, autoDensity: false });
  else source.resize(w, h, 1);
  const s = source;
  for (const c of cells) c.destroy(false);
  cells = Array.from(
    { length: COLS * rows },
    (_, i) =>
      new Texture({
        source: s,
        frame: new Rectangle(
          (i % COLS) * CELL * res,
          Math.floor(i / COLS) * CELL * res,
          CELL * res,
          CELL * res,
        ),
      }),
  );
}

/** Asks for a character this frame; returns the picture it will be in (undefined if there's no room). */
export function pose3d(
  who: object,
  name: ModelName,
  yaw: number,
  cameraAngle: number,
  time: number,
  mv: Move,
): Texture | undefined {
  if (!renderer || orders.length >= cells.length) return undefined;
  const m = remember(who, name, yaw, cameraAngle, time, mv);
  orders.push({
    name,
    pose: m.drawn,
    yaw: m.yaw - cameraAngle,
    moving: !!mv.gait || !!mv.work || !!m.from,
    id: m.id,
  });
  return cells[orders.length - 1];
}

// On a slow device the models are redrawn every other frame, or every third while they're all standing about.
let last = 0;
let pace = 16; // milliseconds a frame, smoothed
let skipped = 0;
let drawn = '';

/** Renders everything asked for this frame. */
export function closeStage(): void {
  if (!renderer || !source || !orders.length) return;
  const now = performance.now();
  pace += (Math.min(200, now - last) - pace) * 0.1;
  last = now;
  const key = orders.map((o) => `${o.id}${o.moving}`).join() + res;
  const rest = orders.some((o) => o.moving) ? 1 : 2;
  if (pace > 28 && key === drawn && skipped < rest) {
    skipped++;
    orders = [];
    return;
  }
  skipped = 0;
  drawn = key;
  const r = renderer;
  px.set(2 / CELL, 2 / CELL);
  const size = CELL * res;
  orders.forEach((o, i) => {
    const x = (i % COLS) * size;
    const y = r.domElement.height - (Math.floor(i / COLS) + 1) * size;
    r.setViewport(x, y, size, size);
    r.setScissor(x, y, size, size);
    r.clear();
    show(o.name, o.pose, o.yaw);
    // Leo's outline is moonlit, so you never lose him in the dark.
    outline.uniforms.inkColor.value = o.name === 'leo' ? MOONLIT : INK;
    r.render(scene, camera);
  });
  orders = [];
  source.update();
}

/** Draws one character onto a page canvas (the lair, the mugshots). `zoom` 1 shows the whole cell. */
export function portrait3d(
  canvas: HTMLCanvasElement,
  name: ModelName,
  o: { yaw: number; time: number; move: Move; zoom?: number; lookAt?: number; who?: object },
): boolean {
  if (!stageReady() || !renderer) return false;
  const r = renderer;
  const w = canvas.width;
  const h = canvas.height;
  if (r.domElement.width < w || r.domElement.height < h) {
    // Room for the picture: the heist sets its own size again on its next frame.
    r.setSize(Math.max(w, r.domElement.width), Math.max(h, r.domElement.height), false);
    res = 0;
    drawn = '';
  }
  const cam = camera.clone();
  const half = CELL / 2 / (o.zoom ?? 1);
  const mid = o.lookAt ?? 32;
  cam.left = (-half * w) / h;
  cam.right = (half * w) / h;
  cam.top = mid + half;
  cam.bottom = mid - half;
  // Lower than the game's camera, so you see the face.
  cam.position.set(0, 22, 100);
  cam.lookAt(0, 0, 0);
  cam.updateProjectionMatrix();
  drawn = '';
  px.set(2 / (cam.right - cam.left), 2 / (cam.top - cam.bottom));
  r.setViewport(0, r.domElement.height - h, w, h);
  r.setScissor(0, r.domElement.height - h, w, h);
  r.clear();
  outline.uniforms.inkColor.value = INK;
  if (o.who) {
    // Kept from frame to frame, so he moves as he does in a heist.
    const m = remember(o.who, name, o.yaw, 0, o.time, o.move);
    show(name, m.drawn, m.yaw);
  } else {
    const pose = new Pose();
    poseFor(name, shape(name).rig, o.move, o.time, pose);
    show(name, pose, o.yaw);
  }
  r.render(scene, cam);
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(r.domElement, 0, 0, w, h, 0, 0, w, h);
  return true;
}
