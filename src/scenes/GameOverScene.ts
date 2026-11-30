import Phaser from 'phaser';
import { formatAccuracy } from '../game/stats';
import { GameOverSchema, type GameOver } from '../schemas/gameOver';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { applyThemeBackground } from '../view/applyThemeBackground';
import { layout } from '../view/boardLayout';
import { drawButton } from '../view/drawButton';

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
    const { mode, winner, stats } = this.result;
    applyThemeBackground(this);
    const { fonts, colors, text } = activeTheme();
    const { sizes, spacing } = tokens;
    const centreX = layout.width / 2;
    const centreY = layout.height / 2;
    const statsStyle = { fontFamily: fonts.family, fontSize: fonts.labelSize, color: colors.textMuted };

    const statsTop = centreY - spacing.titleGap;
    this.add
      .text(centreX, statsTop - spacing.titleGap, winner === 'player1' ? text.winTitle : text.loseTitle, {
        fontFamily: fonts.family,
        fontSize: fonts.titleSize,
        color: colors.text,
      })
      .setOrigin(0.5);
    this.add.text(centreX, statsTop, text.statsLine(text.you, stats.player1, formatAccuracy(stats.player1.accuracy)), statsStyle).setOrigin(0.5);
    this.add
      .text(centreX, statsTop + spacing.statusLineHeight, text.statsLine(text.opponent, stats.player2, formatAccuracy(stats.player2.accuracy)), statsStyle)
      .setOrigin(0.5);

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
