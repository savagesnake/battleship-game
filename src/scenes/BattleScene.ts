import Phaser from 'phaser';
import { chooseShot } from '../game/ai';
import { shotStatus } from '../game/announce';
import { oceanBoard, targetBoard } from '../game/boardCells';
import { applyAction, createGame, viewFor, type ShotOutcome } from '../game/game';
import { statsFor } from '../game/stats';
import type { GameState } from '../schemas/game';
import type { GameOver } from '../schemas/gameOver';
import { GameSetupSchema } from '../schemas/gameSetup';
import { theme } from '../theme';
import { cellAt, layout } from '../view/boardLayout';
import { drawGrid } from '../view/drawGrid';

const HUMAN = 'player1';
const COMPUTER = 'player2';
const COMPUTER_NAME = 'Computer';

// Battle (SPEC §5). Rules live in game/game.ts; this scene renders the human's view and forwards clicks.
export class BattleScene extends Phaser.Scene {
  private state: GameState | null = null;
  private layer: Phaser.GameObjects.Container | null = null;
  /** Last shot's announcement; stays visible until the next shot (SPEC §5.2). */
  private lastOutcome: ShotOutcome | null = null;

  constructor() {
    super('Battle');
  }

  init(data: unknown): void {
    // Scene data is a boundary between scenes, so validate it rather than trust it.
    const parsed = GameSetupSchema.safeParse((data as { setup?: unknown } | undefined)?.setup);
    this.state = parsed.success ? createGame(parsed.data) : null;
    this.layer = null;
    this.lastOutcome = null;
  }

  create(): void {
    if (!this.state) {
      this.scene.start('Menu');
      return;
    }
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const coord = cellAt(layout.target, pointer.x, pointer.y);
      if (coord) this.humanFires(coord);
    });
    this.redraw();
  }

  private humanFires(coord: { row: number; col: number }): void {
    if (!this.state || this.state.winner || this.state.turn !== HUMAN) return;
    const result = applyAction(this.state, { type: 'fire', player: HUMAN, coord });
    // Already-shot cells (and out-of-turn clicks) do nothing and don't use the turn (SPEC §5.1).
    if (!result.ok) return;
    this.state = result.state;
    this.lastOutcome = result.outcome;
    this.redraw();
    if (this.state.winner) this.finishGame();
    else if (this.state.turn === COMPUTER) {
      this.time.delayedCall(theme.timings.aiDelayMs, () => this.computerFires());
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
    this.lastOutcome = result.outcome;
    this.redraw();
    if (this.state.winner) this.finishGame();
  }

  /** Short pause so the final "You sank my …!" is readable, then the game-over screen (SPEC §5.3). */
  private finishGame(): void {
    const state = this.state;
    if (!state?.winner) return;
    const result: GameOver = {
      mode: state.mode,
      winner: state.winner,
      stats: { player1: statsFor(state, 'player1'), player2: statsFor(state, 'player2') },
    };
    this.time.delayedCall(theme.timings.gameOverDelayMs, () => this.scene.start('GameOver', { result }));
  }

  private redraw(): void {
    if (!this.state) return;
    this.layer?.destroy();
    const view = viewFor(this.state, HUMAN);
    const { status } = layout;
    const turnText = this.state.winner
      ? this.state.winner === HUMAN
        ? 'You sank the whole fleet!'
        : 'Your fleet has been sunk'
      : this.state.turn === HUMAN
        ? 'Your turn — fire at the Target grid'
        : 'Computer is aiming…';
    const shotText = this.lastOutcome ? shotStatus(this.lastOutcome, HUMAN, COMPUTER_NAME) : '';
    const [shotLineY, turnLineY] = status.lines;
    const centreX = status.x + status.width / 2;

    this.layer = this.add.container(0, 0, [
      drawGrid(this, layout.target, 'Target', targetBoard(view)),
      drawGrid(this, layout.ocean, 'Your fleet', oceanBoard(view)),
      this.add
        .text(centreX, shotLineY, shotText, {
          fontFamily: theme.fonts.family,
          fontSize: theme.fonts.bodySize,
          color: theme.colors.text,
        })
        .setOrigin(0.5),
      this.add
        .text(centreX, turnLineY, turnText, {
          fontFamily: theme.fonts.family,
          fontSize: theme.fonts.labelSize,
          color: theme.colors.textMuted,
        })
        .setOrigin(0.5),
    ]);
  }
}
