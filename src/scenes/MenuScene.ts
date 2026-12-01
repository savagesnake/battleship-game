import Phaser from 'phaser';
import { GAME_MODES } from '../game/modes';
import { ThemeIdSchema } from '../schemas/theme';
import { tokens } from '../theme';
import { activeTheme, setActiveTheme, THEMES } from '../themes/activeTheme';
import { assetKey, TITLE_IMAGE_KEY } from '../themes/assets';
import { applyThemeBackground } from '../view/applyThemeBackground';
import { fitWithin, menuLayout } from '../view/boardLayout';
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
    const { title, titleArea, modeButtons, themeLabel, themeButtons, themePreviews } = menuLayout;

    // The logo (SPEC §8) when it loaded; otherwise the theme's text title in the same space.
    if (this.textures.exists(TITLE_IMAGE_KEY)) {
      const logo = this.add.image(title.x, title.y, TITLE_IMAGE_KEY);
      const size = fitWithin(logo.width, logo.height, titleArea.width, titleArea.height);
      logo.setDisplaySize(size.width, size.height);
    } else {
      fitText(
        this.add
          .text(title.x, title.y, text.title, { fontFamily: fonts.family, fontSize: fonts.titleSize, color: colors.text })
          .setOrigin(0.5),
        titleArea.width,
      );
    }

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
