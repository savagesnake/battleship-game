import Phaser from 'phaser';
import { chooseShot } from '../game/ai';
import { oceanBoard, targetBoard } from '../game/boardCells';
import { applyAction, createGame, viewFor } from '../game/game';
import type { GameState } from '../schemas/game';
import { GameSetupSchema } from '../schemas/gameSetup';
import { theme } from '../theme';
import { cellAt, layout } from '../view/boardLayout';
import { drawGrid } from '../view/drawGrid';

const HUMAN = 'player1';
const COMPUTER = 'player2';

// Battle (SPEC §5). Rules live in game/game.ts; this scene renders the human's view and forwards clicks.
export class BattleScene extends Phaser.Scene {
  private state: GameState | null = null;
  private layer: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('Battle');
  }

  init(data: unknown): void {
    // Scene data is a boundary between scenes, so validate it rather than trust it.
    const parsed = GameSetupSchema.safeParse((data as { setup?: unknown } | undefined)?.setup);
    this.state = parsed.success ? createGame(parsed.data) : null;
    this.layer = null;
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
    if (!this.state || this.state.turn !== HUMAN) return;
    const result = applyAction(this.state, { type: 'fire', player: HUMAN, coord });
    // Already-shot cells (and out-of-turn clicks) do nothing and don't use the turn (SPEC §5.1).
    if (!result.ok) return;
    this.state = result.state;
    this.redraw();
    if (this.state.turn === COMPUTER) {
      this.time.delayedCall(theme.timings.aiDelayMs, () => this.computerFires());
    }
  }

  private computerFires(): void {
    if (!this.state || this.state.turn !== COMPUTER) return;
    // Math.random is injected here at the scene edge; game logic never calls it.
    const coord = chooseShot(this.state.players[COMPUTER].shots, Math.random);
    const result = applyAction(this.state, { type: 'fire', player: COMPUTER, coord });
    if (!result.ok) return;
    this.state = result.state;
    this.redraw();
  }

  private redraw(): void {
    if (!this.state) return;
    this.layer?.destroy();
    const view = viewFor(this.state, HUMAN);
    const { status } = layout;
    const turnText =
      this.state.turn === HUMAN ? 'Your turn — fire at the Target grid' : 'Computer is aiming…';

    this.layer = this.add.container(0, 0, [
      drawGrid(this, layout.target, 'Target', targetBoard(view)),
      drawGrid(this, layout.ocean, 'Your fleet', oceanBoard(view)),
      this.add
        .text(status.x + status.width / 2, status.y + status.height / 2, turnText, {
          fontFamily: theme.fonts.family,
          fontSize: theme.fonts.bodySize,
          color: theme.colors.text,
        })
        .setOrigin(0.5),
    ]);
  }
}
