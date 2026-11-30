import Phaser from 'phaser';
import { GAME_MODES } from '../game/modes';
import { ThemeIdSchema } from '../schemas/theme';
import { tokens } from '../theme';
import { activeTheme, setActiveTheme, THEMES } from '../themes/activeTheme';
import { assetKey } from '../themes/assets';
import { applyThemeBackground } from '../view/applyThemeBackground';
import { layout, menuLayout } from '../view/boardLayout';
import { drawButton } from '../view/drawButton';
import { fitText } from '../view/fitText';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    applyThemeBackground(this);
    const { fonts, colors, text, id: currentTheme } = activeTheme();
    const { sizes } = tokens;
    const { title, modeButtons, themeLabel, themeButtons, themePreviews } = menuLayout;

    fitText(
      this.add
        .text(title.x, title.y, text.title, { fontFamily: fonts.family, fontSize: fonts.titleSize, color: colors.text })
        .setOrigin(0.5),
      layout.width - tokens.spacing.margin * 2,
    );

    GAME_MODES.forEach((option, index) => {
      const at = modeButtons[index];
      if (!at) return;
      drawButton(this, {
        ...at,
        label: text.modeLabels[option.mode],
        enabled: option.available,
        badge: option.available ? undefined : text.comingSoon,
        onClick: () => this.scene.start('Placement', { mode: option.mode }),
      });
    });

    this.add
      .text(themeLabel.x, themeLabel.y, text.themeLabel, {
        fontFamily: fonts.family,
        fontSize: fonts.labelSize,
        color: colors.textMuted,
      })
      .setOrigin(0.5);

    // Theme picker (SPEC §8.1): switching restarts the menu so everything restyles at once.
    ThemeIdSchema.options.forEach((id, index) => {
      const at = themeButtons[index];
      const previewAt = themePreviews[index];
      if (!at || !previewAt) return;
      drawButton(this, {
        ...at,
        size: 'small',
        label: THEMES[id].label,
        enabled: true,
        selected: id === currentTheme,
        onClick: () => {
          if (id === currentTheme) return;
          setActiveTheme(id);
          this.scene.restart();
        },
      });
      const previewKey = assetKey(id, 'ship', 'Carrier');
      if (this.textures.exists(previewKey)) {
        this.add.image(previewAt.x, previewAt.y, previewKey).setDisplaySize(sizes.pickerShipHeight * 5, sizes.pickerShipHeight);
      }
    });
  }
}
