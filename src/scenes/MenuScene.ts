import Phaser from 'phaser';
import { GAME_MODES } from '../game/modes';
import { ThemeIdSchema } from '../schemas/theme';
import { activeTheme, setActiveTheme } from '../themes/activeTheme';
import { LOGO_KEY } from '../themes/assets';
import { applyThemeBackground } from '../view/applyThemeBackground';
import { fitWithin, menuLayout } from '../view/boardLayout';
import { drawButton } from '../view/drawButton';
import { drawDivider } from '../view/drawDivider';
import { drawPanel } from '../view/drawPanel';
import { drawThemeDisc } from '../view/drawThemeDisc';
import { fitText } from '../view/fitText';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create(): void {
    applyThemeBackground(this, { panel: false });
    const { fonts, colors, text, id: currentTheme } = activeTheme();
    const { title, titleArea, panel, modeButtons, modeButtonWidth, divider, themeLabel, themeDiscs, themeDiscLabels } = menuLayout;

    // The framed panel goes first so the logo can overlap its top edge, as in the design.
    drawPanel(this, panel);

    // The logo (SPEC §8) when it loaded; otherwise the theme's text title in the same space.
    if (this.textures.exists(LOGO_KEY)) {
      const logo = this.add.image(title.x, title.y, LOGO_KEY);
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
        width: modeButtonWidth,
        label: text.modeLabels[option.mode],
        enabled: option.available,
        badge: option.available ? undefined : text.comingSoon,
        onClick: () => this.scene.start('Placement', { mode: option.mode }),
      });
    });

    drawDivider(this, divider.x, divider.y, divider.width);

    this.add
      .text(themeLabel.x, themeLabel.y, fonts.uppercase ? text.themeLabel.toUpperCase() : text.themeLabel, {
        fontFamily: fonts.family,
        fontStyle: fonts.strongWeight,
        fontSize: fonts.buttonSize,
        color: colors.buttonText,
      })
      .setOrigin(0.5)
      .setShadow(0, 2, colors.textShadow, 2);

    // Theme picker (SPEC §8.1): switching restarts the menu so everything restyles at once.
    ThemeIdSchema.options.forEach((id, index) => {
      const centre = themeDiscs[index];
      const labelAt = themeDiscLabels[index];
      if (!centre || !labelAt) return;
      drawThemeDisc(this, {
        centre,
        labelAt,
        themeId: id,
        selected: id === currentTheme,
        onClick: () => {
          if (id === currentTheme) return;
          setActiveTheme(id);
          this.scene.restart();
        },
      });
    });
  }
}
