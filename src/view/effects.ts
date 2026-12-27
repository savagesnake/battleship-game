import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import type { Point, Rect } from './boardLayout';
import { drawText } from './drawText';
import { frameOutline } from './frameOutline';
import { reducedMotion } from './motion';
import { viewRect, viewZoom } from './viewport';

type Scene = Phaser.Scene;
type EmitterConfig = Phaser.Types.GameObjects.Particles.ParticleEmitterConfig;

const { depths, timings, motion, sizes } = tokens;
const ADD = Phaser.BlendModes.ADD;

/** Fires one burst of particles and cleans up after the last of them fades. */
function burst(scene: Scene, at: Point, texture: string, count: number, config: EmitterConfig): void {
  const emitter = scene.add.particles(at.x, at.y, texture, { ...config, emitting: false }).setDepth(depths.effects);
  emitter.once('complete', () => emitter.destroy());
  emitter.explode(count);
}

/** A sprite that grows and fades once: flashes and expanding rings. */
function pulse(
  scene: Scene,
  at: Point,
  texture: string,
  options: { color: number; from: number; to: number; duration: number; alpha?: number; delay?: number },
): void {
  const image = scene.add
    .image(at.x, at.y, texture)
    .setTint(options.color)
    .setBlendMode(ADD)
    .setDepth(depths.effects)
    .setDisplaySize(options.from, options.from)
    .setAlpha(options.delay ? 0 : (options.alpha ?? 1));
  const scale = options.to / image.width;
  scene.tweens.add({
    targets: image,
    scale,
    alpha: { from: options.alpha ?? 1, to: 0 },
    duration: options.duration,
    delay: options.delay ?? 0,
    ease: 'Cubic.out',
    onComplete: () => image.destroy(),
  });
}

export function shake(scene: Scene, intensity: number, duration: number): void {
  // Phaser multiplies the shake by the camera's zoom; undo that so every screen shakes the same amount.
  if (!reducedMotion()) scene.cameras.main.shake(duration, intensity / viewZoom());
}

/** Miss: a column of water, falling droplets and two ripples. */
export function splash(scene: Scene, at: Point, cell: number): void {
  const { foam, waterLight } = activeTheme().colors;
  pulse(scene, at, 'fx:soft', { color: foam, from: cell * 0.6, to: cell * 1.9, duration: 260, alpha: 0.7 });
  pulse(scene, at, 'fx:ring', { color: foam, from: cell * 0.3, to: cell * 2, duration: 700, alpha: 0.85 });
  pulse(scene, at, 'fx:ring', { color: waterLight, from: cell * 0.2, to: cell * 3, duration: 1000, alpha: 0.6, delay: 120 });
  burst(scene, at, 'fx:dot', 22, {
    speed: { min: cell * 0.8, max: cell * 4.2 },
    angle: { min: 230, max: 310 },
    gravityY: cell * 11,
    lifespan: { min: 380, max: 720 },
    scale: { start: (cell / 32) * 0.2, end: 0.02 },
    alpha: { start: 0.95, end: 0 },
    tint: foam,
  });
  burst(scene, at, 'fx:puff', 9, {
    speed: { min: cell * 0.3, max: cell * 1.3 },
    lifespan: { min: 350, max: 650 },
    scale: { start: (cell / 64) * 0.35, end: (cell / 64) * 1 },
    alpha: { start: 0.4, end: 0 },
    tint: foam,
  });
}

/** Hit: flash, shockwave, fireball, sparks and smoke. `power` scales the lot for sinkings. */
export function explosion(scene: Scene, at: Point, cell: number, power = 1): void {
  const { fireHot, fire, smoke } = activeTheme().colors;
  const unit = (cell / 64) * power;
  pulse(scene, at, 'fx:soft', { color: fireHot, from: cell * power, to: cell * 4.4 * power, duration: 320 });
  pulse(scene, at, 'fx:ring', { color: fire, from: cell * 0.4, to: cell * 3.4 * power, duration: 520, alpha: 0.9 });
  burst(scene, at, 'fx:puff', 12, {
    speed: { min: cell * 0.3, max: cell * 1.6 * power },
    lifespan: { min: 600, max: 1300 },
    scale: { start: unit * 0.6, end: unit * 1.7 },
    alpha: { start: 0.6, end: 0 },
    tint: smoke,
  });
  burst(scene, at, 'fx:puff', 16, {
    speed: { min: cell * 0.4, max: cell * 2.4 * power },
    lifespan: { min: 220, max: 520 },
    scale: { start: unit * 1.2, end: 0 },
    alpha: { start: 0.95, end: 0 },
    tint: [fireHot, fire, fire],
    blendMode: 'ADD',
  });
  burst(scene, at, 'fx:dot', 18, {
    speed: { min: cell * 2, max: cell * 7 * power },
    gravityY: cell * 6,
    lifespan: { min: 300, max: 800 },
    scale: { start: (cell / 32) * 0.17, end: 0 },
    tint: [fireHot, fire],
    blendMode: 'ADD',
  });
}

/** Explosions run along the hull from bow to stern, then one big one. */
export function sinkShip(scene: Scene, cells: readonly Point[], cell: number): void {
  cells.forEach((at, i) => scene.time.delayedCall(i * timings.sinkStepMs, () => explosion(scene, at, cell, 0.8)));
  const middle = {
    x: cells.reduce((sum, c) => sum + c.x, 0) / cells.length,
    y: cells.reduce((sum, c) => sum + c.y, 0) / cells.length,
  };
  scene.time.delayedCall(cells.length * timings.sinkStepMs, () => {
    explosion(scene, middle, cell, 1.6);
    shake(scene, motion.sunkShake, 380);
  });
}

/** Gun flash where the player's shell leaves their ship. */
export function muzzleFlash(scene: Scene, at: Point, cell: number): void {
  const { fireHot, smoke } = activeTheme().colors;
  pulse(scene, at, 'fx:soft', { color: fireHot, from: cell * 0.6, to: cell * 2.4, duration: 220 });
  burst(scene, at, 'fx:puff', 6, {
    speed: { min: cell * 0.3, max: cell * 1.2 },
    lifespan: { min: 300, max: 600 },
    scale: { start: (cell / 64) * 0.4, end: cell / 64 },
    alpha: { start: 0.45, end: 0 },
    tint: smoke,
  });
}

/** A glowing shell on an arc from one point to another, trailing fire. Calls back when it lands. */
export function fireShell(scene: Scene, from: Point, to: Point, cell: number, onLand: () => void): void {
  const { fireHot, fire } = activeTheme().colors;
  const distance = Phaser.Math.Distance.BetweenPoints(from, to);
  const lift = Math.min(distance * 0.28, cell * 5);
  const curve = new Phaser.Curves.QuadraticBezier(
    new Phaser.Math.Vector2(from.x, from.y),
    new Phaser.Math.Vector2((from.x + to.x) / 2, Math.min(from.y, to.y) - lift),
    new Phaser.Math.Vector2(to.x, to.y),
  );
  const shell = scene.add
    .image(from.x, from.y, 'fx:soft')
    .setTint(fireHot)
    .setBlendMode(ADD)
    .setDisplaySize(cell * 0.7, cell * 0.7)
    .setDepth(depths.effects + 1);
  const baseScale = shell.scale;
  const trail = scene.add
    .particles(0, 0, 'fx:soft', {
      emitting: false,
      lifespan: 240,
      scale: { start: baseScale * 0.85, end: 0 },
      alpha: { start: 0.28, end: 0 },
      tint: [fireHot, fire],
      blendMode: 'ADD',
    })
    .setDepth(depths.effects);
  const point = new Phaser.Math.Vector2();
  const flight = { t: 0 };
  let trailed = 0;
  scene.tweens.add({
    targets: flight,
    t: 1,
    duration: timings.shellFlightMs,
    ease: 'Sine.in',
    onUpdate: () => {
      // Fill in the path since the last frame, so the trail is unbroken at any frame rate.
      const steps = Math.max(1, Math.ceil(((flight.t - trailed) * distance) / (cell * 0.12)));
      for (let i = 1; i <= steps; i++) {
        curve.getPoint(trailed + ((flight.t - trailed) * i) / steps, point);
        trail.emitParticleAt(point.x, point.y);
      }
      trailed = flight.t;
      // Bigger mid-flight, as if it rose towards the viewer.
      shell.setPosition(point.x, point.y).setScale(baseScale * (1 + Math.sin(flight.t * Math.PI) * 0.9));
    },
    onComplete: () => {
      shell.destroy();
      scene.time.delayedCall(400, () => trail.destroy());
      onLand();
    },
  });
}

/** Word that pops over the impact and floats away. */
export function callout(scene: Scene, at: Point, cell: number, label: string, color: string): void {
  const text = drawText(scene, at.x, at.y - cell * 0.7, label, { size: 'sectionTitleSize', strong: true, color, shadow: true })
    .setDepth(depths.banner)
    .setAlpha(0);
  scene.tweens.add({ targets: text, alpha: 1, scale: { from: 0.6, to: 1 }, duration: 140, ease: 'Back.out' });
  scene.tweens.add({
    targets: text,
    y: at.y - cell * 1.7,
    alpha: 0,
    delay: 520,
    duration: 360,
    ease: 'Sine.in',
    onComplete: () => text.destroy(),
  });
}

/** Strip that sweeps across a board to announce a sinking, on the half away from `subject` so it doesn't cover it. */
export function banner(scene: Scene, board: Rect, subject: Point, label: string, tone: 'good' | 'bad'): void {
  const { colors, shape } = activeTheme();
  const height = sizes.bannerHeight;
  const box = { x: -board.width / 2, y: -height / 2, width: board.width, height };
  const color = tone === 'good' ? colors.accent : colors.previewInvalid;
  const y = board.y + board.height * (subject.y < board.y + board.height / 2 ? 0.78 : 0.22);
  const strip = scene.add.graphics();
  strip
    .fillStyle(colors.surface, 0.93)
    .fillPoints(frameOutline(box, shape), true)
    .lineStyle(2, color, 1)
    .strokePoints(frameOutline(box, shape), true, true);
  const text = drawText(scene, 0, 0, label, {
    size: 'headlineSize',
    strong: true,
    color: tone === 'good' ? colors.accentText : colors.textDanger,
    maxWidth: board.width - tokens.spacing.margin * 2,
  });
  const root = scene.add
    .container(board.x + board.width / 2, y, [strip, text])
    .setDepth(depths.banner)
    .setScale(1, 0)
    .setAlpha(0);
  scene.tweens.add({ targets: root, scaleY: 1, alpha: 1, duration: timings.fadeMs, ease: 'Back.out' });
  scene.tweens.add({ targets: text, x: { from: -40, to: 0 }, duration: timings.enterMs, ease: 'Cubic.out' });
  scene.tweens.add({
    targets: root,
    scaleY: 0,
    alpha: 0,
    delay: timings.fadeMs + timings.bannerHoldMs,
    duration: timings.fadeMs,
    ease: 'Cubic.in',
    onComplete: () => root.destroy(),
  });
}

/** Sparks drifting up across the whole window, matching the embers in the background art. */
export function driftingEmbers(scene: Scene, frequency: number): void {
  if (reducedMotion()) return;
  const { fire, fireHot } = activeTheme().colors;
  const view = viewRect();
  scene.add
    .particles(0, 0, 'fx:dot', {
      x: { min: view.x - view.width * 0.2, max: view.x + view.width },
      y: { min: view.y + view.height * 0.5, max: view.y + view.height + 20 },
      speedX: { min: 20, max: 90 },
      speedY: { min: -120, max: -40 },
      lifespan: { min: 2600, max: 5200 },
      scale: { start: 0.16, end: 0.02 },
      alpha: { start: 0.9, end: 0 },
      tint: [fire, fireHot],
      blendMode: 'ADD',
      frequency,
      advance: 3000,
    })
    .setDepth(depths.scrim + 1);
}
