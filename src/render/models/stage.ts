// Draws the 3D characters: one small WebGL canvas holds a cell for each character on screen, and the heist
// draws those cells like any other picture. Everything here is seen from the game's own 2:1 camera.
import {
  FrontSide,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  SkinnedMesh,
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
  leo: 60,
  luna: 60,
  mittens: 60,
  sammy: 60,
  prof: 60,
  nightclaw: 68,
  watch: 56,
  sleepy: 56,
  captain: 59,
  sniffer: 37,
  robo: 62,
};

const VERTEX = `
attribute vec3 color;
attribute vec3 finish;
attribute vec3 grain;
varying vec3 vColor;
varying vec3 vFinish;
varying vec3 vGrain;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vRest;
uniform float shell;
#include <skinning_pars_vertex>
void main() {
  #include <skinbase_vertex>
  #include <beginnormal_vertex>
  #include <skinnormal_vertex>
  #include <begin_vertex>
  #include <skinning_vertex>
  vNormal = normalize(normalMatrix * objectNormal);
  vec4 mv = modelViewMatrix * vec4(transformed, 1.0);
  // Fur: the same surface again a little farther out, drooping, with only the hairs drawn.
  mv.xyz += (vNormal + vec3(0.0, -0.45 * shell, 0.0)) * finish.z * shell;
  vView = mv.xyz;
  gl_Position = projectionMatrix * mv;
  if (shell > 0.0 && finish.z <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  vColor = color;
  vFinish = finish;
  vGrain = grain;
  vRest = position;
}`;
const FRAGMENT = `
varying vec3 vColor;
varying vec3 vFinish;
varying vec3 vGrain;
varying vec3 vNormal;
varying vec3 vView;
varying vec3 vRest;
uniform float shell;
uniform float moonlit;
uniform float exposure;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y);
}
/** Tilts a surface by a height, worked out from how the height changes between pixels. */
vec3 bump(vec3 n, float h) {
  vec3 dx = dFdx(vView);
  vec3 dy = dFdy(vView);
  vec3 r1 = cross(dy, n);
  vec3 r2 = cross(n, dx);
  float det = dot(dx, r1);
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(max(abs(det), 1e-5) * n - g);
}
/** What a polished surface sees around it: a dim room, a warm lamp up to the left, moonlight on the right. */
vec3 room(vec3 r) {
  vec3 c = mix(vec3(0.05, 0.045, 0.07), vec3(0.16, 0.19, 0.32), smoothstep(-0.3, 0.8, r.y));
  c += vec3(1.5, 1.25, 0.95) * smoothstep(0.62, 0.92, dot(r, normalize(vec3(-0.55, 0.65, 0.5))));
  c += vec3(0.35, 0.5, 0.95) * smoothstep(0.6, 0.95, dot(r, normalize(vec3(0.85, 0.25, 0.1))));
  return c;
}
void main() {
  float stuff = floor(vGrain.z + 0.5);
  bool fur = stuff == 1.0;
  bool cloth = stuff == 2.0;
  bool metal = stuff == 3.0;
  bool eye = stuff == 4.0;
  vec3 base = pow(vColor, vec3(2.2));
  base = mix(vec3(dot(base, vec3(0.3, 0.59, 0.11))), base, 0.84);
  vec3 n = normalize(vNormal);
  vec3 smoothN = n;
  float gloss = vFinish.x;
  // Detail finer than a pixel is left out, or it would crawl as they move.
  float fine = 1.0 - smoothstep(0.12, 0.42, max(fwidth(vGrain.x), fwidth(vGrain.y) * 0.4));

  if (fur) {
    float hair = noise(vec2(vGrain.x * 7.5 + noise(vGrain.xy * 0.5) * 1.1, vGrain.y * 0.7));
    float clump = noise(vec2(vGrain.x * 1.1, vGrain.y * 0.5) + 7.0);
    if (shell > 0.0 && hair * 0.72 + clump * 0.42 < 0.3 + shell * 0.62) discard;
    base *= mix(1.0, 0.62 + 0.55 * hair + 0.3 * clump, 0.35 + 0.65 * fine);
    base *= mix(0.72, 1.12, shell);
    n = bump(n, (hair * 0.16 + clump * 0.2) * fine);
  } else if (cloth) {
    // Folds where it bends and hangs, and a weave you only see close up.
    float fold = noise(vRest.xy * vec2(0.55, 0.32) + vRest.z * 0.3) + 0.5 * noise(vRest.zy * vec2(0.8, 0.5) + 3.0);
    float weave = sin(vRest.x * 9.0 + vRest.z * 9.0) * sin(vRest.y * 9.0);
    n = bump(n, fold * 0.55 + weave * 0.004 * fine);
    base *= 0.94 + 0.12 * noise(vRest.xy * 2.0 + vRest.z) + weave * 0.03 * fine;
  } else if (metal) {
    base *= 0.88 + 0.2 * noise(vRest.xy * 0.9 + vRest.z * 0.7);
  } else if (eye) {
    float r = length(vGrain.xy);
    float a = atan(vGrain.y, vGrain.x);
    // The iris: rays, darker toward the rim, lit from below as light passes through it.
    vec3 iris = base * (0.65 + 0.7 * noise(vec2(a * 9.0, r * 5.0)));
    iris *= 1.0 + 0.8 * smoothstep(0.2, -0.7, vGrain.y);
    iris = mix(iris, base * 0.18, smoothstep(0.62, 0.84, r));
    float slit = length(vec2(vGrain.x / 0.2, vGrain.y / 0.66));
    float pupil = mix(r / 0.36, slit, gloss);
    float edge = max(fwidth(pupil), 0.06);
    base = mix(vec3(0.004), iris, smoothstep(1.0 - edge, 1.0 + edge, pupil));
    base = mix(base, vec3(0.006), smoothstep(0.86, 0.96, r));
    gloss = 1.0;
  }

  vec3 v = vec3(0.0, 0.0, 1.0);
  vec3 lamp = normalize(vec3(-0.5, 0.72, 0.6));
  // Fur and cloth let light round their edges; hard things don't.
  float wrap = fur ? 0.4 : cloth ? 0.22 : 0.05;
  float key = max(0.0, (dot(n, lamp) + wrap) / (1.0 + wrap));
  float up = n.y * 0.5 + 0.5;
  vec3 around = mix(vec3(0.13, 0.105, 0.14), vec3(0.42, 0.47, 0.72), up);
  // Less light gets in low down, and under the chin and arms.
  around *= mix(0.6, 1.0, smoothstep(0.0, 24.0, vRest.y));
  vec3 light = vec3(1.75, 1.6, 1.36) * key + around;
  float edge = 1.0 - max(0.0, smoothN.z);
  float moon = smoothstep(0.45, 1.0, edge) * smoothstep(0.0, 0.75, smoothN.x * 0.9 + smoothN.y * 0.35);
  vec3 c;
  if (metal) {
    vec3 seen = room(reflect(-v, n));
    c = base * (seen * 2.6 + light * 0.22);
  } else {
    c = base * light;
    if (fur) {
      // Light catching along the hairs.
      float t = dot(n, normalize(lamp + v));
      c += (base * 0.9 + 0.02) * pow(max(0.0, t), 14.0) * 0.8;
    } else if (cloth) c += base * pow(edge, 3.0) * 0.6;
    float f = 0.04 + 0.96 * pow(1.0 - max(0.0, n.z), 5.0);
    float sharp = mix(10.0, 180.0, gloss * gloss);
    c += vec3(1.0, 0.93, 0.8) * pow(max(0.0, dot(n, normalize(lamp + v))), sharp) * gloss * (eye ? 2.6 : 0.5);
    c += room(reflect(-v, n)) * f * gloss * 0.8;
  }
  c += vec3(0.3, 0.42, 0.85) * moon * (fur || cloth ? 0.42 : 0.3) * (1.0 + moonlit);
  c = mix(c, base * 1.9, vFinish.y);
  c *= exposure;
  // Film-like rolling off of the brightest parts.
  c = c * (1.0 + c * 0.12) / (1.0 + c * 0.62);
  gl_FragColor = vec4(pow(c, vec3(1.0 / 2.2)), 1.0);
}`;
/** Fur is drawn as layers one above another: one in a heist, many up close. */
const LAYERS = { heist: 1, close: 16 };

interface Shape {
  kit: Kit;
  geometry: BufferGeometry;
  rig: Rig;
}
interface Model {
  mesh: SkinnedMesh;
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
/** Leo gets more moonlight than the rest, so you never lose him in the dark. */
const moonlit = { value: 0 };
/** Heists tint everyone by the light they stand in, so they start brighter there. */
const exposure = { value: 1 };
function material(shell: number): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { shell: { value: shell }, moonlit, exposure },
    side: FrontSide,
  });
}
const skin = material(0);
const coats = { heist: layers(LAYERS.heist), close: layers(LAYERS.close) };
function layers(n: number): ShaderMaterial[] {
  return Array.from({ length: n }, (_, i) => material(n > 1 ? (i + 1) / n : 0.6));
}
type Look = keyof typeof LAYERS;
/** How smooth the models are for each. */
const SMOOTH: Record<Look, number> = { heist: 0.5, close: 1.25 };

const kits = new Map<string, Shape>();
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

function shape(name: ModelName, look: Look = 'heist'): Shape {
  const id = `${name} ${look}`;
  let s = kits.get(id);
  if (!s) {
    const kit = isCat(name) ? buildCat(name, SMOOTH[look]) : buildGuard(name, SMOOTH[look]);
    s = { kit, geometry: kit.geometry(), rig: new Rig(kit.bones) };
    kits.set(id, s);
  }
  return s;
}
function isCat(n: ModelName): n is 'leo' | 'luna' | 'mittens' | 'sammy' | 'prof' | 'nightclaw' {
  return ['leo', 'luna', 'mittens', 'sammy', 'prof', 'nightclaw'].includes(n);
}

function model(name: ModelName, look: Look): Model {
  const id = `${name} ${look}`;
  const have = pool.get(id);
  if (have) return have;
  const { kit, geometry } = shape(name, look);
  const { root, skeleton, byName } = kit.skeleton();
  const mesh = new SkinnedMesh(geometry, skin);
  mesh.add(root);
  mesh.bind(skeleton, mesh.matrixWorld);
  coats[look].forEach((m, i) => {
    const fur = new SkinnedMesh(geometry, m);
    fur.bind(skeleton, mesh.matrixWorld);
    fur.renderOrder = i + 1;
    fur.frustumCulled = false;
    mesh.add(fur);
  });
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);
  const m: Model = {
    mesh,
    bones: byName,
    rest: new Map([...byName].map(([n, b]) => [n, [b.position.x, b.position.y, b.position.z]])),
  };
  pool.set(id, m);
  return m;
}

const images = new Map<string, string>();
/** A still picture of a character for the menus: all of them, or a head and shoulders with the night behind. */
export function modelImage(name: ModelName, shot: 'full' | 'face' = 'full'): string | undefined {
  const id = `${name} ${shot}`;
  const have = images.get(id);
  if (have) return have;
  if (!stageReady()) return undefined;
  const c = document.createElement('canvas');
  c.width = c.height = 400;
  const face = shot === 'face';
  const drawn = portrait3d(c, name, {
    yaw: face ? 0.42 : 0.5,
    time: 1,
    move: { id: '', mood: name === 'sleepy' || face ? '' : 'wary', load: 0.6 },
    zoom: face ? 5.6 : name === 'sniffer' ? 2.3 : 1.85,
    lookAt: face ? tall(name) * 0.8 : name === 'sniffer' ? 22 : 35,
  });
  if (!drawn) return undefined;
  if (face) {
    const g = c.getContext('2d')!;
    const night = g.createRadialGradient(170, 130, 20, 200, 200, 280);
    night.addColorStop(0, '#5a5f9c');
    night.addColorStop(1, '#14163a');
    g.globalCompositeOperation = 'destination-over';
    g.fillStyle = night;
    g.fillRect(0, 0, 400, 400);
  }
  const url = c.toDataURL('image/png');
  images.set(id, url);
  return url;
}
/** A model's height in its own units. */
function tall(name: ModelName): number {
  return TALL[name] / Math.cos(ELEV);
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

function show(name: ModelName, pose: Pose, yaw: number, look: Look): void {
  const m = model(name, look);
  moonlit.value = name === 'leo' ? 1.6 : 0;
  exposure.value = look === 'heist' ? 1.55 : 1.05;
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
  const size = CELL * res;
  orders.forEach((o, i) => {
    const x = (i % COLS) * size;
    const y = r.domElement.height - (Math.floor(i / COLS) + 1) * size;
    r.setViewport(x, y, size, size);
    r.setScissor(x, y, size, size);
    r.clear();
    show(o.name, o.pose, o.yaw, 'heist');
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
  r.setViewport(0, r.domElement.height - h, w, h);
  r.setScissor(0, r.domElement.height - h, w, h);
  r.clear();
  if (o.who) {
    // Kept from frame to frame, so he moves as he does in a heist.
    const m = remember(o.who, name, o.yaw, 0, o.time, o.move);
    show(name, m.drawn, m.yaw, 'close');
  } else {
    const pose = new Pose();
    poseFor(name, shape(name).rig, o.move, o.time, pose);
    show(name, pose, o.yaw, 'close');
  }
  r.render(scene, cam);
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(r.domElement, 0, 0, w, h, 0, 0, w, h);
  return true;
}
