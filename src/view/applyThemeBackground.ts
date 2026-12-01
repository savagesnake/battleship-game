import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { layout } from './boardLayout';

/**
 * Each scene sits on a translucent panel in the theme's colour, so the page background image shows
 * faintly through while grids and text stay readable (SPEC §8). Also sets the page colour, which is
 * what shows if the background image is missing.
 */
export function applyThemeBackground(scene: Phaser.Scene, options: { panel?: boolean } = {}): void {
  const color = activeTheme().colors.background;
  // The menu draws its own framed panel, so the background art runs right up to it, as in the design.
  if (options.panel !== false) {
    scene.add
      .rectangle(0, 0, layout.width, layout.height, color, tokens.sizes.panelAlpha)
      .setOrigin(0)
      .setDepth(-1);
  }
  document.body.style.backgroundColor = `#${color.toString(16).padStart(6, '0')}`;
}
