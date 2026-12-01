import Phaser from 'phaser';
import { chooseShot } from '../game/ai';
import { shotStatus } from '../game/announce';
import { oceanBoard, targetBoard } from '../game/boardCells';
import { applyAction, createGame, viewFor, type ShotOutcome } from '../game/game';
import { statsFor } from '../game/stats';
import type { GameState } from '../schemas/game';
import type { GameOver } from '../schemas/gameOver';
import { GameSetupSchema } from '../schemas/gameSetup';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { applyThemeBackground } from '../view/applyThemeBackground';
import { cellAt, layout } from '../view/boardLayout';
import { drawButton } from '../view/drawButton';
import { drawConfirmDialog } from '../view/drawConfirmDialog';
import { drawGrid } from '../view/drawGrid';
import { fitText } from '../view/fitText';

const HUMAN = 'player1';
const COMPUTER = 'player2';

// Battle (SPEC §5). Rules live in game/game.ts; this scene renders the human's view and forwards clicks.
export class BattleScene extends Phaser.Scene {
  private state: GameState | null = null;
  private layer: Phaser.GameObjects.Container | null = null;
  /** Last shot's announcement; stays visible until the next shot (SPEC §5.2). */
  private lastOutcome: ShotOutcome | null = null;
  /** Open surrender confirmation, if any; the scene clock is paused while it's up (SPEC §5.4). */
  private dialog: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('Battle');
  }

  init(data: unknown): void {
    // Scene data is a boundary between scenes, so validate it rather than trust it.
    const parsed = GameSetupSchema.safeParse((data as { setup?: unknown } | undefined)?.setup);
    this.state = parsed.success ? createGame(parsed.data) : null;
    this.layer = null;
    this.lastOutcome = null;
    this.dialog = null;
  }

  create(): void {
    if (!this.state) {
      this.scene.start('Menu');
      return;
    }
    applyThemeBackground(this);
    this.time.paused = false;
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const coord = cellAt(layout.target, pointer.x, pointer.y);
      if (coord) this.humanFires(coord);
    });
    this.input.keyboard?.on('keydown-ESC', () => this.closeSurrenderDialog());
    this.redraw();
  }

  /** Confirm first; the game pauses (a pending computer shot waits) while the dialog is open. */
  private openSurrenderDialog(): void {
    if (!this.state || this.state.winner || this.dialog) return;
    const { text } = activeTheme();
    this.time.paused = true;
    this.dialog = drawConfirmDialog(this, {
      title: text.surrenderConfirmTitle,
      body: text.surrenderConfirmBody,
      cancelLabel: text.keepFighting,
      confirmLabel: text.confirmSurrender,
      onCancel: () => this.closeSurrenderDialog(),
      onConfirm: () => this.humanSurrenders(),
    });
  }

  private closeSurrenderDialog(): void {
    if (!this.dialog) return;
    this.dialog.destroy();
    this.dialog = null;
    this.time.paused = false;
  }

  private humanSurrenders(): void {
    this.closeSurrenderDialog();
    if (!this.state) return;
    const result = applyAction(this.state, { type: 'surrender', player: HUMAN });
    if (!result.ok) return;
    this.state = result.state;
    this.redraw();
    this.finishGame();
  }

  private humanFires(coord: { row: number; col: number }): void {
    if (!this.state || this.state.winner || this.state.turn !== HUMAN || this.dialog) return;
    const result = applyAction(this.state, { type: 'fire', player: HUMAN, coord });
    // Already-shot cells (and out-of-turn clicks) do nothing and don't use the turn (SPEC §5.1).
    if (!result.ok) return;
    this.state = result.state;
    if (result.outcome.result !== 'surrender') this.lastOutcome = result.outcome;
    this.redraw();
    if (this.state.winner) this.finishGame();
    else if (this.state.turn === COMPUTER) {
      this.time.delayedCall(tokens.timings.aiDelayMs, () => this.computerFires());
    }
  }

  private computerFires(): void {
    if (!this.state || this.state.winner || this.state.turn !== COMPUTER) return;
    // Math.random is injected here at the scene edge; game logic never calls it.
    // The AI only gets the computer's own view, so it can't see unsunk human ships (SPEC §6).
    const coord = chooseShot(viewFor(this.state, COMPUTER), Math.random);
    const result = applyAction(this.state, { type: 'fire', player: COMPUTER, coord });
    if (!result.ok) return;
    this.state = result.state;
    if (result.outcome.result !== 'surrender') this.lastOutcome = result.outcome;
    this.redraw();
    if (this.state.winner) this.finishGame();
  }

  /**
   * Short pause so the final "You sank my …!" (or the revealed enemy fleet after a surrender) can be
   * seen, then the game-over screen (SPEC §5.3, §5.4).
   */
  private finishGame(): void {
    const state = this.state;
    if (!state?.winner || !state.endReason) return;
    const result: GameOver = {
      mode: state.mode,
      winner: state.winner,
      endReason: state.endReason,
      stats: { player1: statsFor(state, 'player1'), player2: statsFor(state, 'player2') },
    };
    const delay = state.endReason === 'surrender' ? tokens.timings.surrenderRevealMs : tokens.timings.gameOverDelayMs;
    this.time.delayedCall(delay, () => this.scene.start('GameOver', { result }));
  }

  private redraw(): void {
    if (!this.state) return;
    this.layer?.destroy();
    const view = viewFor(this.state, HUMAN);
    const { status } = layout;
    const { text, fonts, colors } = activeTheme();
    const surrendered = this.state.endReason === 'surrender';
    const turnText = surrendered
      ? ''
      : this.state.winner
        ? this.state.winner === HUMAN
          ? text.youSankFleet
          : text.yourFleetSunk
        : this.state.turn === HUMAN
          ? text.yourTurn
          : text.opponentAiming;
    const shotText = surrendered
      ? text.surrenderedStatus
      : this.lastOutcome
        ? shotStatus(this.lastOutcome, HUMAN, text)
        : '';
    const [shotLineY, turnLineY] = status.lines;
    const centreX = status.x + status.width / 2;

    // Surrender is offered only while the game is in progress (SPEC §5.4).
    const surrenderButton = this.state.winner
      ? []
      : [
          drawButton(this, {
            ...layout.titleButton,
            size: 'tiny',
            label: text.surrender,
            enabled: true,
            onClick: () => this.openSurrenderDialog(),
          }),
        ];

    this.layer = this.add.container(0, 0, [
      ...surrenderButton,
      drawGrid(this, layout.target, text.targetTitle, targetBoard(view)),
      drawGrid(this, layout.ocean, text.fleetTitle, oceanBoard(view)),
      fitText(
        this.add
          .text(centreX, shotLineY, shotText, { fontFamily: fonts.family, fontSize: fonts.bodySize, color: colors.text })
          .setOrigin(0.5),
        layout.width - tokens.spacing.margin,
      ),
      fitText(
        this.add
          .text(centreX, turnLineY, turnText, { fontFamily: fonts.family, fontSize: fonts.labelSize, color: colors.textMuted })
          .setOrigin(0.5),
        layout.width - tokens.spacing.margin,
      ),
    ]);
  }
}
