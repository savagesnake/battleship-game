import Phaser from 'phaser';
import { formatStats } from '../game/stats';
import { GameOverSchema, type GameOver } from '../schemas/gameOver';
import { theme } from '../theme';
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
    const { fonts, colors, sizes, spacing } = theme;
    const centreX = layout.width / 2;
    const centreY = layout.height / 2;
    const statsStyle = { fontFamily: fonts.family, fontSize: fonts.labelSize, color: colors.textMuted };

    const statsTop = centreY - spacing.titleGap;
    this.add
      .text(centreX, statsTop - spacing.titleGap, winner === 'player1' ? 'You win!' : 'The computer wins', {
        fontFamily: fonts.family,
        fontSize: fonts.titleSize,
        color: colors.text,
      })
      .setOrigin(0.5);
    this.add.text(centreX, statsTop, formatStats('You', stats.player1), statsStyle).setOrigin(0.5);
    this.add
      .text(centreX, statsTop + spacing.statusLineHeight, formatStats('Computer', stats.player2), statsStyle)
      .setOrigin(0.5);

    const firstButtonY = centreY + spacing.titleGap + sizes.buttonHeight / 2;
    drawButton(this, {
      x: centreX,
      y: firstButtonY,
      label: 'Play again',
      enabled: true,
      onClick: () => this.scene.start('Placement', { mode }),
    });
    drawButton(this, {
      x: centreX,
      y: firstButtonY + sizes.buttonHeight + spacing.buttonGap,
      label: 'Main menu',
      enabled: true,
      onClick: () => this.scene.start('Menu'),
    });
  }
}
