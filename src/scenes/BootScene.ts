import Phaser from 'phaser';
import { tokens } from '../theme';
import { activeTheme, THEMES } from '../themes/activeTheme';
import { BRAND_ASSETS, themeAssets, themeUiArt, UI_FONT } from '../themes/assets';
import { createEffectTextures, useTrueAdditiveBlend } from '../view/effectTextures';
import { setBackdrop } from '../view/pageBackground';
import { fitCamera, layouts } from '../view/viewport';

// Loads every theme's sprites up front (small files), so switching themes is instant.
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload(): void {
    fitCamera(this);
    setBackdrop('bright');
    const { colors } = activeTheme();
    const { layout } = layouts();
    const { loadingBarWidth: width, loadingBarHeight: height } = tokens.sizes;
    const x = (layout.width - width) / 2;
    const y = layout.height / 2;
    this.add.rectangle(x, y, width, height, colors.surfaceRaised).setOrigin(0, 0.5);
    const bar = this.add.rectangle(x, y, 0, height, colors.accent).setOrigin(0, 0.5);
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
      for (const art of themeUiArt(theme)) this.load.image(art.key, art.path);
    }
  }

  create(): void {
    createEffectTextures(this);
    useTrueAdditiveBlend(this.sys.renderer);
    // Text is drawn onto canvases, so the font must be ready before the first scene draws any.
    // If it can't load, the theme's fallback fonts take over.
    loadUiFont()
      .catch((error: unknown) => console.warn('UI font not loaded; using fallback fonts', error))
      .finally(() => this.scene.start('Menu'));
  }
}

async function loadUiFont(): Promise<void> {
  const face = new FontFace(UI_FONT.family, `url("${UI_FONT.path}")`, { weight: UI_FONT.weights });
  document.fonts.add(await face.load());
}
