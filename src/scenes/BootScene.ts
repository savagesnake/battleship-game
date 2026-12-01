import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme, THEMES } from '../themes/activeTheme';
import { BRAND_ASSETS, themeAssets } from '../themes/assets';
import { layout } from '../view/boardLayout';
import { applyThemeBackground } from '../view/applyThemeBackground';

// Loads every theme's sprites up front (small files), so switching themes is instant.
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    applyThemeBackground(this);
    const { colors } = activeTheme();
    const { loadingBarWidth: width, loadingBarHeight: height } = tokens.sizes;
    const x = (layout.width - width) / 2;
    const y = layout.height / 2;
    this.add.rectangle(x, y, width, height, colors.buttonFillDisabled).setOrigin(0, 0.5);
    const bar = this.add.rectangle(x, y, 0, height, colors.buttonFill).setOrigin(0, 0.5);
    this.load.on('progress', (progress: number) => bar.setSize(width * progress, height));

    // A missing file isn't fatal: the view helpers fall back to drawn shapes.
    this.load.on('loaderror', (file: Phaser.Loader.File) => console.warn(`Missing art: ${file.src}`));

    // Everything goes through the image loader, SVG included: if a file is missing and a dev server
    // answers with an HTML page instead of a 404, it simply fails to decode and reports a load error.
    // (Phaser's SVG loader crashes on non-SVG content.) SVGs therefore need width/height attributes.
    for (const asset of BRAND_ASSETS) this.load.image(asset.key, asset.path);
    for (const theme of Object.values(THEMES)) {
      for (const asset of themeAssets(theme, tokens.sizes.artCellPx)) {
        this.load.image(asset.key, asset.path);
      }
    }
  }

  create(): void {
    this.scene.start('Menu');
  }
}
