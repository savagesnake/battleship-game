import Phaser from 'phaser';
import { activeTheme } from '../themes/activeTheme';

/** The game config's background is fixed at boot, so each scene applies the active theme's on create. */
export function applyThemeBackground(scene: Phaser.Scene): void {
  const color = activeTheme().colors.background;
  scene.cameras.main.setBackgroundColor(color);
  document.body.style.backgroundColor = `#${color.toString(16).padStart(6, '0')}`;
}
