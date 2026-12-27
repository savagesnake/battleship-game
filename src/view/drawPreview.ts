import Phaser from 'phaser';
import type { PlacementPreview } from '../game/placementState';
import type { PlacedShip } from '../schemas/ship';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { cellTopLeft, type GridLayout } from './boardLayout';
import { drawGhostShip } from './drawShip';

/** The ship where it would go, over green cells if it fits or red if it doesn't (SPEC §4.3). */
export function drawPreview(
  scene: Phaser.Scene,
  grid: GridLayout,
  preview: PlacementPreview,
  ship: PlacedShip,
): Phaser.GameObjects.Container {
  const { colors } = activeTheme();
  const color = preview.valid ? colors.previewValid : colors.previewInvalid;
  const cells = scene.add.graphics();
  for (const coord of preview.cells) {
    const { x, y } = cellTopLeft(grid, coord);
    cells
      .fillStyle(color, tokens.alphas.previewAlpha)
      .fillRect(x, y, grid.cellSize, grid.cellSize)
      .lineStyle(1.5, color, 0.9)
      .strokeRect(x, y, grid.cellSize, grid.cellSize);
  }
  // A ship that hangs off the edge would be drawn outside the board, so only its cells are shown.
  const ghost = preview.valid ? [drawGhostShip(scene, grid, ship)] : [];
  return scene.add.container(0, 0, [cells, ...ghost]).setDepth(tokens.depths.reticle);
}
