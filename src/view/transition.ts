import Phaser from 'phaser';
import { tokens } from '../theme';
import { setBackdrop, type BackdropMood } from './pageBackground';
import { fitCamera } from './viewport';

/** Every scene starts here: camera, background, and a fade-in (skipped when only the window size changed). */
export function openScene(scene: Phaser.Scene, mood: BackdropMood, options: { instant?: boolean } = {}): void {
  fitCamera(scene);
  setBackdrop(mood);
  scene.input.enabled = true;
  scene.time.paused = false;
  if (options.instant) return;
  const camera = scene.cameras.main;
  camera.setAlpha(0);
  scene.tweens.add({ targets: camera, alpha: 1, duration: tokens.timings.fadeMs });
}

/** Fades out, then starts another scene. Input is off meanwhile, so a double click can't start it twice. */
export function goTo(scene: Phaser.Scene, key: string, data?: object): void {
  scene.input.enabled = false;
  scene.tweens.add({
    targets: scene.cameras.main,
    alpha: 0,
    duration: tokens.timings.fadeMs,
    onComplete: () => scene.scene.start(key, data),
  });
}

/** Slides a group of objects in, one after another. */
export function enterInTurn(
  scene: Phaser.Scene,
  groups: readonly Phaser.GameObjects.Container[],
  from: { x?: number; y?: number },
): void {
  groups.forEach((group, i) => {
    const { x, y } = group;
    group.setAlpha(0).setPosition(x + (from.x ?? 0), y + (from.y ?? 0));
    scene.tweens.add({
      targets: group,
      x,
      y,
      alpha: 1,
      delay: tokens.timings.fadeMs + i * tokens.timings.staggerMs,
      duration: tokens.timings.enterMs,
      ease: 'Cubic.out',
    });
  });
}
