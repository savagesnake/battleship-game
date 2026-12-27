import Phaser from 'phaser';
import { GAME_MODES } from '../game/modes';
import { ThemeIdSchema } from '../schemas/theme';
import { tokens } from '../theme';
import { activeTheme, setActiveTheme } from '../themes/activeTheme';
import { LOGO_KEY } from '../themes/assets';
import { fitWithin } from '../view/boardLayout';
import { drawButton } from '../view/drawButton';
import { drawText } from '../view/drawText';
import { drawThemeCard } from '../view/drawThemeCard';
import { driftingEmbers } from '../view/effects';
import { reducedMotion } from '../view/motion';
import { enterInTurn, goTo, openScene } from '../view/transition';
import { isRelayout, layouts, viewRect } from '../view/viewport';

// Main menu (SPEC §2, §7): logo, game modes and theme choice on one screen.
export class MenuScene extends Phaser.Scene {
  private animateIn = true;

  constructor() {
    super('Menu');
  }

  init(data: unknown): void {
    this.animateIn = !isRelayout(data);
  }

  create(): void {
    openScene(this, 'bright', { instant: !this.animateIn });
    const { text, id: currentTheme } = activeTheme();
    const { menu } = layouts();
    this.drawScrim();
    driftingEmbers(this, 70);

    const groups = [this.drawLogo()];
    GAME_MODES.forEach((option, index) => {
      const at = menu.modeButtons[index];
      if (!at) return;
      groups.push(
        drawButton(this, {
          ...at,
          label: text.modeLabels[option.mode],
          variant: option.available ? 'primary' : 'secondary',
          enabled: option.available,
          align: 'left',
          badge: option.available ? undefined : text.comingSoon,
          onClick: () => goTo(this, 'Placement', { mode: option.mode }),
        }).root,
      );
    });

    const { themeLabel } = menu;
    const picker = this.add.container(0, 0, [
      drawText(this, themeLabel.x, themeLabel.y, text.themeLabel, { size: 'sectionTitleSize', strong: true, origin: [0, 0.5], shadow: true }),
    ]);
    // Theme picker (SPEC §8.1): switching rebuilds the menu so everything restyles at once.
    ThemeIdSchema.options.forEach((id, index) => {
      const rect = menu.themeCards[index];
      if (!rect) return;
      picker.add(
        drawThemeCard(this, rect, id, {
          selected: id === currentTheme,
          onClick: () => {
            if (id === currentTheme) return;
            setActiveTheme(id);
            goTo(this, 'Menu');
          },
        }),
      );
    });
    groups.push(picker);
    if (this.animateIn) enterInTurn(this, groups, { x: -36 });
  }

  /** The logo (SPEC §8) over a slow ember glow, or the theme's text title when the image is missing. */
  private drawLogo(): Phaser.GameObjects.Container {
    const { colors, text } = activeTheme();
    const { logo: box } = layouts().menu;
    const root = this.add.container(box.x + box.width / 2, box.y + box.height / 2);
    if (!this.textures.exists(LOGO_KEY)) {
      return root.add(drawText(this, 0, 0, text.title, { size: 'displaySize', strong: true, maxWidth: box.width, shadow: true }));
    }
    const logo = this.add.image(0, 0, LOGO_KEY);
    const size = fitWithin(logo.width, logo.height, box.width, box.height);
    logo.setDisplaySize(size.width, size.height);
    const glow = this.add
      .image(0, size.height * 0.34, 'fx:soft')
      .setDisplaySize(size.width * 1.1, size.height * 0.9)
      .setTint(colors.fire)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(0.28);
    if (!reducedMotion()) {
      this.tweens.add({ targets: glow, alpha: 0.5, duration: 1700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    }
    return root.add([glow, logo]);
  }

  /** Shade behind the menu column that fades out into the art. */
  private drawScrim(): void {
    const { colors } = activeTheme();
    const { menu, layout } = layouts();
    const view = viewRect();
    const g = this.add.graphics().setDepth(tokens.depths.scrim);
    const shade = colors.background;
    if (layout.shape === 'tall') {
      g.fillStyle(shade, 0.6).fillRect(view.x, view.y, view.width, view.height);
      return;
    }
    const edge = menu.column.x + menu.column.width;
    const solid = edge - view.x;
    g.fillGradientStyle(shade, shade, shade, shade, 0.88, 0.66, 0.88, 0.66).fillRect(view.x, view.y, solid, view.height);
    g.fillGradientStyle(shade, shade, shade, shade, 0.66, 0, 0.66, 0).fillRect(edge, view.y, menu.column.width * 0.7, view.height);
  }
}
