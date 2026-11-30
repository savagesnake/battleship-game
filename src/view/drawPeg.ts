import Phaser from 'phaser';
import type { Coord } from '../schemas/coord';
import type { ShotResult } from '../schemas/shot';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { cellCenter, type GridLayout } from './boardLayout';

/** Red peg for a hit, white for a miss (SPEC §5.2). */
export function drawPeg(
  scene: Phaser.Scene,
  grid: GridLayout,
  coord: Coord,
  result: ShotResult,
): Phaser.GameObjects.Arc {
  const { x, y } = cellCenter(grid, coord);
  const { colors } = activeTheme();
  const color = result === 'hit' ? colors.pegHit : colors.pegMiss;
  return scene.add.circle(x, y, tokens.sizes.pegRadius, color);
}
