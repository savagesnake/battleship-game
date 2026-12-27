import Phaser from 'phaser';
import type { Coord } from '../schemas/coord';
import type { ShotResult } from '../schemas/shot';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { assetKey } from '../themes/assets';
import { cellCenter, type GridLayout } from './boardLayout';
import { reducedMotion } from './motion';

/** Hit or miss marker (SPEC §5.2): the theme's sprite, or a red/white circle if it's missing. Hits smoulder. */
export function drawPeg(
  scene: Phaser.Scene,
  grid: GridLayout,
  coord: Coord,
  result: ShotResult,
): Phaser.GameObjects.Container {
  const { x, y } = cellCenter(grid, coord);
  const { colors, id } = activeTheme();
  const key = assetKey(id, result === 'hit' ? 'pegHit' : 'pegMiss');
  const root = scene.add.container(x, y);
  if (result === 'hit') {
    const glow = scene.add
      .image(0, 0, 'fx:soft')
      .setDisplaySize(grid.cellSize * 1.7, grid.cellSize * 1.7)
      .setTint(colors.fire)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.45);
    root.add(glow);
    if (!reducedMotion()) {
      const flicker = scene.tweens.add({
        targets: glow,
        alpha: 0.75,
        duration: 500 + ((coord.row * 5 + coord.col * 3) % 7) * 70,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      });
      root.once('destroy', () => flicker.remove());
    }
  }
  root.add(
    scene.textures.exists(key)
      ? scene.add.image(0, 0, key).setDisplaySize(grid.cellSize, grid.cellSize)
      : scene.add.circle(0, 0, tokens.sizes.pegRadius, result === 'hit' ? colors.pegHit : colors.pegMiss),
  );
  return root;
}
