import Phaser from 'phaser';
import { isMuted, playSound, toggleMute } from '../audio/playSound';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import type { Point } from './boardLayout';
import { drawButton } from './drawButton';

/** Speaker button (SPEC §8.3): turns all sound off and on. The M key does the same. */
export function drawSoundButton(scene: Phaser.Scene, at: Point): Phaser.GameObjects.Container {
  const { sizes, depths } = tokens;
  const icon = scene.add.graphics();
  const toggle = () => {
    toggleMute(scene);
    paintIcon(icon);
    // Confirms that sound is back; when muting, silence says enough.
    playSound(scene, 'click');
  };
  const { root } = drawButton(scene, {
    ...at,
    width: sizes.soundButtonWidth,
    height: sizes.smallButtonHeight,
    label: '',
    sound: null,
    onClick: toggle,
  });
  root.add(icon).setDepth(depths.hud);
  paintIcon(icon);
  scene.input.keyboard?.on('keydown-M', (event: KeyboardEvent) => {
    if (!event.repeat) toggle();
  });
  return root;
}

/** A speaker with sound waves, or with a cross when muted. */
function paintIcon(icon: Phaser.GameObjects.Graphics): void {
  const { colors } = activeTheme();
  const muted = isMuted();
  const color = Phaser.Display.Color.HexStringToColor(muted ? colors.textMuted : colors.text).color;
  // Everything is a fraction of the button, so the icon scales with it.
  const unit = tokens.sizes.smallButtonHeight / 36;
  const vec = (x: number, y: number) => new Phaser.Math.Vector2(x * unit, y * unit);
  icon
    .clear()
    .fillStyle(color, 1)
    .fillPoints([vec(-10, -3), vec(-6, -3), vec(-1, -8), vec(-1, 8), vec(-6, 3), vec(-10, 3)], true)
    .lineStyle(2 * unit, color, 1);
  if (muted) {
    icon.lineBetween(4 * unit, -4 * unit, 11 * unit, 4 * unit).lineBetween(4 * unit, 4 * unit, 11 * unit, -4 * unit);
    return;
  }
  for (const radius of [5, 10]) icon.beginPath().arc(1 * unit, 0, radius * unit, -0.85, 0.85).strokePath();
}
