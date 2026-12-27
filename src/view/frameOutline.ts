import Phaser from 'phaser';
import type { ThemeShape } from '../themes/types';
import type { Rect } from './boardLayout';
import { framePoints } from './framePoints';

/** `framePoints` as the vectors Phaser's Graphics expects. */
export function frameOutline(rect: Rect, shape: ThemeShape): Phaser.Math.Vector2[] {
  return framePoints(rect, shape).map(({ x, y }) => new Phaser.Math.Vector2(x, y));
}
