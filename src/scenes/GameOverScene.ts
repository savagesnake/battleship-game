import Phaser from 'phaser';
import { dipMusic } from '../audio/music';
import { playSound } from '../audio/playSound';
import { formatAccuracy, type PlayerStats } from '../game/stats';
import { GameOverSchema, type GameOver } from '../schemas/gameOver';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { drawButton } from '../view/drawButton';
import { drawPanel } from '../view/drawPanel';
import { drawSoundButton } from '../view/drawSoundButton';
import { drawText } from '../view/drawText';
import { driftingEmbers } from '../view/effects';
import { goTo, openScene } from '../view/transition';
import { isRelayout, layouts } from '../view/viewport';

const STATS = ['shots', 'hits', 'accuracy'] as const;

// Game over (SPEC §5.3): winner, simple stats side by side, Play again / Main menu.
export class GameOverScene extends Phaser.Scene {
  private result: GameOver | null = null;
  private animateIn = true;

  constructor() {
    super('GameOver');
  }

  init(data: unknown): void {
    this.animateIn = !isRelayout(data);
    if (!this.animateIn) return;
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
    const won = winner === 'player1';
    openScene(this, won ? 'bright' : 'dim', { instant: !this.animateIn });
    const { colors, text } = activeTheme();
    const { results, layout } = layouts();
    if (won) driftingEmbers(this, 35);

    drawSoundButton(this, layout.hud.soundAlone);

    const title = drawText(
      this,
      results.title.x,
      results.title.y,
      endReason === 'surrender' && !won ? text.surrenderedTitle : won ? text.winTitle : text.loseTitle,
      {
        size: 'displaySize',
        strong: true,
        color: won ? colors.accentText : colors.text,
        maxWidth: results.title.width,
        shadow: true,
      },
    );
    drawPanel(this, results.panel, { alpha: 0.9 });
    const [youAt, enemyAt] = results.heads;
    drawText(this, youAt.x, youAt.y, text.you, { size: 'sectionTitleSize', strong: true, color: won ? colors.accentText : colors.textMuted });
    drawText(this, enemyAt.x, enemyAt.y, text.opponent, { size: 'sectionTitleSize', strong: true, color: won ? colors.textMuted : colors.accentText });

    const rule = this.add.graphics().lineStyle(1, colors.edge, 0.4);
    STATS.forEach((stat, i) => {
      const row = results.rows[i];
      if (!row) return;
      const top = row.y - tokens.sizes.resultsRowHeight / 2;
      rule.lineBetween(results.panel.x + tokens.spacing.panelPadding, top, results.panel.x + results.panel.width - tokens.spacing.panelPadding, top);
      drawText(this, row.centre, row.y, text.statLabels[stat], { size: 'bodySize', color: colors.textMuted });
      this.countUp(row.left, row.y, stats.player1, stat);
      this.countUp(row.right, row.y, stats.player2, stat);
    });

    const [again, menu] = results.buttons;
    drawButton(this, { ...again, variant: 'primary', label: text.playAgain, onClick: () => goTo(this, 'Placement', { mode }) });
    drawButton(this, { ...menu, label: text.mainMenu, onClick: () => goTo(this, 'Menu') });

    if (this.animateIn) {
      dipMusic();
      playSound(this, won ? 'win' : 'lose');
      const scale = title.scale;
      this.tweens.add({ targets: title, scale: { from: scale * 1.5, to: scale }, alpha: { from: 0, to: 1 }, duration: tokens.timings.enterMs, ease: 'Cubic.out' });
    }
  }

  /** A stat that counts up to its final value. */
  private countUp(x: number, y: number, stats: PlayerStats, stat: (typeof STATS)[number]): void {
    const format = (value: number) => (stat === 'accuracy' ? formatAccuracy(value) : String(Math.round(value)));
    const label = drawText(this, x, y, format(stats[stat]), { size: 'headlineSize', strong: true });
    if (!this.animateIn) return;
    const counter = { value: 0 };
    label.setText(format(0));
    this.tweens.add({
      targets: counter,
      value: stats[stat],
      duration: tokens.timings.countUpMs,
      delay: tokens.timings.fadeMs,
      ease: 'Cubic.out',
      onUpdate: () => label.setText(format(counter.value)),
      onComplete: () => label.setText(format(stats[stat])),
    });
  }
}
