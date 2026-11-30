import Phaser from 'phaser';
import type { Coord } from '../schemas/coord';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { assetKey } from '../themes/assets';
import { cellTopLeft, type GridLayout } from './boardLayout';

/** Water cell with its grid-line border: the theme's water tile, or a flat colour if the art is missing. */
export function drawCell(scene: Phaser.Scene, grid: GridLayout, coord: Coord): Phaser.GameObjects.GameObject[] {
  const { x, y } = cellTopLeft(grid, coord);
  const { colors, id } = activeTheme();
  const key = assetKey(id, 'water');
  const hasArt = scene.textures.exists(key);

  const border = scene.add
    .rectangle(x, y, grid.cellSize, grid.cellSize, colors.water, hasArt ? 0 : 1)
    .setOrigin(0)
    .setStrokeStyle(tokens.sizes.gridLineWidth, colors.gridLine);
  if (!hasArt) return [border];

  const tile = scene.add.image(x, y, key).setOrigin(0).setDisplaySize(grid.cellSize, grid.cellSize);
  // Border goes above the tile so grid lines stay visible.
  border.setDepth(tile.depth + 1);
  return [tile, border];
}
