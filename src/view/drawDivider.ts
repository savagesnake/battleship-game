import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';

/** Engraved rule between panel sections: a dark groove with a metal highlight under it. */
export function drawDivider(scene: Phaser.Scene, x: number, y: number, width: number): Phaser.GameObjects.Graphics {
  const { colors } = activeTheme();
  const { dividerWidth } = tokens.sizes;
  return scene.add
    .graphics()
    .lineStyle(dividerWidth * 2, colors.plateShadow, 1)
    .lineBetween(x - width / 2, y - dividerWidth, x + width / 2, y - dividerWidth)
    .lineStyle(dividerWidth * 2, colors.plateHighlight, 0.75)
    .lineBetween(x - width / 2, y + dividerWidth, x + width / 2, y + dividerWidth);
}
