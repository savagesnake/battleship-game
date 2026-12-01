import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { layout } from './boardLayout';
import { drawPanel } from './drawPanel';

/**
 * Each scene sits on the theme's framed, riveted panel (SPEC §8), translucent so the page background
 * image shows faintly through while grids and text stay readable. Also sets the page colour, which
 * is what shows if the background image is missing.
 */
export function applyThemeBackground(scene: Phaser.Scene, options: { panel?: boolean } = {}): void {
  const color = activeTheme().colors.background;
  // The menu draws its own framed panel, so the background art runs right up to it, as in the design.
  if (options.panel !== false) {
    for (const part of drawPanel(scene, { x: 0, y: 0, width: layout.width, height: layout.height }, { fillAlpha: tokens.sizes.panelAlpha })) {
      (part as Phaser.GameObjects.Graphics).setDepth(-1);
    }
  }
  document.body.style.backgroundColor = `#${color.toString(16).padStart(6, '0')}`;
}
