import Phaser from 'phaser';
import { formatAccuracy } from '../game/stats';
import { GameOverSchema, type GameOver } from '../schemas/gameOver';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { applyThemeBackground } from '../view/applyThemeBackground';
import { layout } from '../view/boardLayout';
import { drawButton } from '../view/drawButton';
import { fitText } from '../view/fitText';

// Game over (SPEC §5.3): winner, simple stats, Play again / Main menu.
export class GameOverScene extends Phaser.Scene {
  private result: GameOver | null = null;

  constructor() {
    super('GameOver');
  }

  init(data: unknown): void {
    // Scene data is a boundary between scenes, so validate it rather than trust it.
    const parsed = GameOverSchema.safeParse((data as { result?: unknown } | undefined)?.result);
    this.result = parsed.success ? parsed.data : null;
  }

  create(): void {
    if (!this.result) {
      this.scene.start('Menu');
      return;
    }
    const { mode, winner, endReason, stats } = this.result;
    applyThemeBackground(this);
    const { fonts, colors, text } = activeTheme();
    const { sizes, spacing } = tokens;
    const centreX = layout.width / 2;
    const centreY = layout.height / 2;
    const statsStyle = { fontFamily: fonts.family, fontSize: fonts.labelSize, color: colors.textMuted };

    const statsTop = centreY - spacing.titleGap;
    const maxWidth = layout.width - spacing.margin * 2;
    const titleText =
      endReason === 'surrender' && winner !== 'player1'
        ? text.surrenderedTitle
        : winner === 'player1'
          ? text.winTitle
          : text.loseTitle;
    fitText(
      this.add
        .text(centreX, statsTop - spacing.titleGap, fonts.uppercase ? titleText.toUpperCase() : titleText, {
          fontFamily: fonts.family,
          fontStyle: fonts.strongWeight,
          fontSize: fonts.titleSize,
          color: colors.text,
        })
        .setOrigin(0.5)
        .setShadow(0, 3, colors.textShadow, 3),
      maxWidth,
    );
    const statsLine = (who: string, player: 'player1' | 'player2') =>
      text.statsLine(who, stats[player], formatAccuracy(stats[player].accuracy));
    fitText(this.add.text(centreX, statsTop, statsLine(text.you, 'player1'), statsStyle).setOrigin(0.5), maxWidth);
    fitText(
      this.add
        .text(centreX, statsTop + spacing.statusLineHeight, statsLine(text.opponent, 'player2'), statsStyle)
        .setOrigin(0.5),
      maxWidth,
    );

    const firstButtonY = centreY + spacing.titleGap + sizes.buttonHeight / 2;
    drawButton(this, {
      x: centreX,
      y: firstButtonY,
      label: text.playAgain,
      enabled: true,
      onClick: () => this.scene.start('Placement', { mode }),
    });
    drawButton(this, {
      x: centreX,
      y: firstButtonY + sizes.buttonHeight + spacing.buttonGap,
      label: text.mainMenu,
      enabled: true,
      onClick: () => this.scene.start('Menu'),
    });
  }
}
