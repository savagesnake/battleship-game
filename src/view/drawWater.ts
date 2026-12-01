import Phaser from 'phaser';
import { BOARD_SIZE } from '../game/constants';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { assetKey } from '../themes/assets';
import type { GridLayout } from './boardLayout';

/**
 * The grid's water and lines as two objects: one tiled sprite of the theme's water tile (or a flat
 * colour if the art is missing) and one Graphics for every grid line. Drawing per cell would mean
 * hundreds of objects per grid, redrawn after every shot.
 */
export function drawWater(scene: Phaser.Scene, grid: GridLayout): Phaser.GameObjects.GameObject[] {
  const { colors, id } = activeTheme();
  const size = grid.cellSize * BOARD_SIZE;
  const key = assetKey(id, 'water');

  let water: Phaser.GameObjects.GameObject;
  if (scene.textures.exists(key)) {
    const tileWidth = scene.textures.get(key).getSourceImage().width;
    water = scene.add
      .tileSprite(grid.originX, grid.originY, size, size, key)
      .setOrigin(0)
      .setTileScale(grid.cellSize / tileWidth);
  } else {
    water = scene.add.rectangle(grid.originX, grid.originY, size, size, colors.water).setOrigin(0);
  }

  const lines = scene.add.graphics().lineStyle(tokens.sizes.gridLineWidth, colors.gridLine, 1);
  for (let i = 0; i <= BOARD_SIZE; i++) {
    const offset = i * grid.cellSize;
    lines.lineBetween(grid.originX + offset, grid.originY, grid.originX + offset, grid.originY + size);
    lines.lineBetween(grid.originX, grid.originY + offset, grid.originX + size, grid.originY + offset);
  }
  return [water, lines];
}
