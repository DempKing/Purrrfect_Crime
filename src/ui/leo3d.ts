// Leo's 3D model on his page in the lair: he stands there showing off, and turns when you drag him.
import { portrait3d } from '../render/models/stage';

let yaw = 0.45;

/** Brings the canvas to life until it leaves the page. False if this device can't draw 3D. */
export function mountLeo(canvas: HTMLCanvasElement, load: number, still: boolean): boolean {
  const draw = (time: number) =>
    portrait3d(canvas, 'leo', {
      yaw,
      time,
      move: { id: 'proud', mood: 'proud', load },
      zoom: 1.45,
      lookAt: 34,
      who: still ? undefined : canvas,
    });
  if (!draw(1)) return false;
  let from: number | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    from = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (from === null) return;
    yaw += (e.clientX - from) * 0.014;
    from = e.clientX;
    if (still) draw(1);
  });
  const drop = () => (from = null);
  canvas.addEventListener('pointerup', drop);
  canvas.addEventListener('pointercancel', drop);
  if (still) return true;
  const start = performance.now();
  const frame = (now: number) => {
    if (!canvas.isConnected) return;
    if (canvas.offsetParent) draw(1 + (now - start) / 1000);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return true;
}
