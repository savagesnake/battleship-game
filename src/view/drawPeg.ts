import Phaser from 'phaser';
import type { Coord } from '../schemas/coord';
import type { ShotResult } from '../schemas/shot';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { assetKey } from '../themes/assets';
import { cellCenter, type GridLayout } from './boardLayout';

/** Hit or miss marker (SPEC §5.2): the theme's sprite, or a red/white circle if the art is missing. */
export function drawPeg(
  scene: Phaser.Scene,
  grid: GridLayout,
  coord: Coord,
  result: ShotResult,
): Phaser.GameObjects.Image | Phaser.GameObjects.Arc {
  const { x, y } = cellCenter(grid, coord);
  const { colors, id } = activeTheme();
  const key = assetKey(id, result === 'hit' ? 'pegHit' : 'pegMiss');
  if (scene.textures.exists(key)) {
    return scene.add.image(x, y, key).setDisplaySize(grid.cellSize, grid.cellSize);
  }
  return scene.add.circle(x, y, tokens.sizes.pegRadius, result === 'hit' ? colors.pegHit : colors.pegMiss);
}
