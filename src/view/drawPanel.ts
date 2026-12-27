import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { uiArtKey } from '../themes/assets';
import type { Rect } from './boardLayout';
import { frameOutline } from './frameOutline';

/** Dark glass panel in the theme's corner shape (SPEC §8), or its panel art as a nine-slice when supplied. */
export function drawPanel(
  scene: Phaser.Scene,
  rect: Rect,
  options: { alpha?: number } = {},
): Phaser.GameObjects.Graphics | Phaser.GameObjects.NineSlice {
  const { colors, id, shape } = activeTheme();
  const artKey = uiArtKey(id, 'panel');
  if (scene.textures.exists(artKey)) {
    return scene.add.nineslice(
      rect.x + rect.width / 2, rect.y + rect.height / 2, artKey, undefined, rect.width, rect.height, 24, 24, 24, 24,
    );
  }
  const points = frameOutline(rect, shape);
  return scene.add
    .graphics()
    .fillStyle(colors.surface, options.alpha ?? tokens.alphas.panelAlpha)
    .fillPoints(points, true)
    .lineStyle(1.5, colors.edge, 0.55)
    .strokePoints(points, true, true);
}
