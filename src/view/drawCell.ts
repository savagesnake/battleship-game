import Phaser from 'phaser';
import type { Coord } from '../schemas/coord';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { cellTopLeft, type GridLayout } from './boardLayout';

/** Empty water cell with its grid-line border. */
export function drawCell(scene: Phaser.Scene, grid: GridLayout, coord: Coord): Phaser.GameObjects.Rectangle {
  const { x, y } = cellTopLeft(grid, coord);
  const { colors } = activeTheme();
  return scene.add
    .rectangle(x, y, grid.cellSize, grid.cellSize, colors.water)
    .setOrigin(0)
    .setStrokeStyle(tokens.sizes.gridLineWidth, colors.gridLine);
}
