import Phaser from 'phaser';
import { startMusic, stopMusic } from '../audio/music';
import { playSound } from '../audio/playSound';
import { chooseShot } from '../game/ai';
import { shotStatus } from '../game/announce';
import { oceanBoard, targetBoard } from '../game/boardCells';
import { enemyFleetStatus, ownFleetStatus } from '../game/fleetStatus';
import { applyAction, createGame, hasShot, viewFor, type ShotOutcome } from '../game/game';
import { statsFor, statsForShots } from '../game/stats';
import { isSunk } from '../game/sunk';
import type { Coord } from '../schemas/coord';
import type { GameState } from '../schemas/game';
import type { GameOver } from '../schemas/gameOver';
import { GameSetupSchema } from '../schemas/gameSetup';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { cellAt, cellCenter, type Point } from '../view/boardLayout';
import { drawConfirmDialog } from '../view/drawConfirmDialog';
import { banner, callout, explosion, fireShell, muzzleFlash, shake, sinkShip, splash } from '../view/effects';
import { FleetRoster } from '../view/fleetRoster';
import { GridView, shipCellCentres } from '../view/gridView';
import { createHud, type HudView } from '../view/hud';
import { goTo, openScene } from '../view/transition';
import { isRelayout, layouts, viewRect } from '../view/viewport';

const HUMAN = 'player1';
const COMPUTER = 'player2';

interface BattleUi {
  hud: HudView;
  target: GridView;
  ocean: GridView;
  targetRoster: FleetRoster;
  oceanRoster: FleetRoster | null;
}

/**
 * Battle (SPEC §5). Rules live in game/game.ts; this scene renders the human's view and forwards clicks.
 * A shot is applied to the state at once, but only drawn when its shell lands, so the screen never
 * gives the result away early.
 */
export class BattleScene extends Phaser.Scene {
  private state: GameState | null = null;
  private ui: BattleUi | null = null;
  /** Last shot's announcement; stays visible until the next shot (SPEC §5.2). */
  private lastOutcome: ShotOutcome | null = null;
  /** True from firing until the turn is the human's again and they've seen the reply land. */
  private busy = false;
  private animateIn = true;
  /** Open surrender confirmation, if any; the scene clock is paused while it's up (SPEC §5.4). */
  private dialog: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('Battle');
  }

  init(data: unknown): void {
    this.ui = null;
    this.dialog = null;
    this.busy = false;
    this.animateIn = !isRelayout(data);
    // A window resize rebuilds the screen but keeps the game in progress.
    if (!this.animateIn) return;
    // Scene data is a boundary between scenes, so validate it rather than trust it.
    const parsed = GameSetupSchema.safeParse((data as { setup?: unknown } | undefined)?.setup);
    this.state = parsed.success ? createGame(parsed.data) : null;
    this.lastOutcome = null;
  }

  create(): void {
    if (!this.state) {
      this.scene.start('Menu');
      return;
    }
    openScene(this, 'dim', { instant: !this.animateIn });
    const { text } = activeTheme();
    const { layout } = layouts();
    this.ui = {
      hud: createHud(this, { label: text.surrender, onClick: () => this.openSurrenderDialog() }),
      target: new GridView(this, layout.target, { title: text.targetTitle, oceanOffset: 40 }),
      ocean: new GridView(this, layout.ocean, { title: text.fleetTitle }),
      targetRoster: new FleetRoster(this, layout.targetRoster),
      oceanRoster: layout.oceanRoster ? new FleetRoster(this, layout.oceanRoster) : null,
    };

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => this.aim(pointer));
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      const coord = cellAt(layout.target, pointer.worldX, pointer.worldY);
      if (coord) this.humanFires(coord);
    });
    this.input.keyboard?.on('keydown-ESC', () => this.closeSurrenderDialog());

    this.refresh();
    // After a resize mid-turn, pick up where the game was.
    if (this.state.winner) {
      this.finishGame();
      return;
    }
    startMusic(this);
    if (this.state.turn === COMPUTER) {
      this.busy = true;
      this.scheduleComputer();
    }
  }

  private canFire(): boolean {
    return this.state !== null && !this.state.winner && this.state.turn === HUMAN && !this.busy && !this.dialog;
  }

  /** The reticle only appears on cells that can actually be fired at. */
  private aim(pointer: Phaser.Input.Pointer): void {
    if (!this.ui || !this.state) return;
    const coord = this.canFire() ? cellAt(this.ui.target.grid, pointer.worldX, pointer.worldY) : null;
    const open = coord !== null && !hasShot(this.state, HUMAN, coord);
    this.ui.target.setHover(open ? coord : null);
    this.input.setDefaultCursor(open ? 'crosshair' : 'default');
  }

  /** Confirm first; the game pauses (a pending computer shot waits) while the dialog is open. */
  private openSurrenderDialog(): void {
    if (!this.state || this.state.winner || this.dialog) return;
    const { text } = activeTheme();
    this.time.paused = true;
    this.ui?.target.setHover(null);
    this.input.setDefaultCursor('default');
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
    this.refresh();
    this.finishGame();
  }

  private humanFires(coord: Coord): void {
    if (!this.canFire() || !this.state) return;
    const result = applyAction(this.state, { type: 'fire', player: HUMAN, coord });
    // Already-shot cells (and out-of-turn clicks) do nothing and don't use the turn (SPEC §5.1).
    if (!result.ok || result.outcome.result === 'surrender') return;
    this.state = result.state;
    this.animateShot(result.outcome);
  }

  private scheduleComputer(): void {
    this.time.delayedCall(tokens.timings.aiDelayMs, () => this.computerFires());
  }

  private computerFires(): void {
    if (!this.state || this.state.winner || this.state.turn !== COMPUTER) return;
    // Math.random is injected here at the scene edge; game logic never calls it.
    // The AI only gets the computer's own view, so it can't see unsunk human ships (SPEC §6).
    const coord = chooseShot(viewFor(this.state, COMPUTER), Math.random);
    const result = applyAction(this.state, { type: 'fire', player: COMPUTER, coord });
    if (!result.ok || result.outcome.result === 'surrender') return;
    this.state = result.state;
    this.animateShot(result.outcome);
  }

  /** Sends the shell over; the result is drawn when it lands. */
  private animateShot(outcome: ShotOutcome): void {
    if (!this.ui) return;
    this.busy = true;
    const byHuman = outcome.shooter === HUMAN;
    const board = byHuman ? this.ui.target : this.ui.ocean;
    const { cellSize } = board.grid;
    this.ui.target.setHover(null);
    this.input.setDefaultCursor('default');
    const release = board.lockOn(outcome.coord);
    const from = byHuman ? this.ownGun() : this.enemyGun();
    // Enemy guns always sound the same distance away, so they never hint at where the ships are.
    playSound(this, byHuman ? 'gun' : 'enemyGun');
    playSound(this, 'whistle');
    if (byHuman) muzzleFlash(this, from, cellSize);
    fireShell(this, from, cellCenter(board.grid, outcome.coord), cellSize, () => {
      release();
      this.landShot(outcome, board);
    });
  }

  /** One of the player's ships still afloat (the first shot can come from any). */
  private ownGun(): Point {
    const { state, ui } = this;
    if (!state || !ui) return { x: 0, y: 0 };
    const view = viewFor(state, HUMAN);
    const afloat = view.fleet.filter((ship) => !isSunk(ship, view.incomingShots));
    const ship = afloat[Phaser.Math.Between(0, afloat.length - 1)];
    const cells = ship ? shipCellCentres(ui.ocean.grid, ship) : [];
    return cells[Math.floor(cells.length / 2)] ?? { x: ui.ocean.bounds.x, y: ui.ocean.bounds.y };
  }

  /** Enemy shells come in from off screen, so they never hint at where the enemy ships are. */
  private enemyGun(): Point {
    const view = viewRect();
    return { x: view.x + view.width * Phaser.Math.FloatBetween(0.7, 1), y: view.y - tokens.spacing.margin };
  }

  private landShot(outcome: ShotOutcome, board: GridView): void {
    if (!this.state || !this.ui) return;
    const { text, colors } = activeTheme();
    const { cellSize } = board.grid;
    const byHuman = outcome.shooter === HUMAN;
    const at = cellCenter(board.grid, outcome.coord);
    this.lastOutcome = outcome;

    playSound(this, outcome.result === 'miss' ? 'splash' : outcome.sunk ? 'sink' : 'explosion');
    if (outcome.result === 'miss') {
      splash(this, at, cellSize);
      callout(this, at, cellSize, text.missCallout, colors.text);
    } else {
      if (!byHuman) board.flashDamage();
      if (outcome.sunk) {
        const view = viewFor(this.state, HUMAN);
        const ship = (byHuman ? view.sunkEnemyShips : view.fleet).find((s) => s.name === outcome.ship);
        if (ship) sinkShip(this, shipCellCentres(board.grid, ship), cellSize);
        const name = text.shipNames[outcome.ship];
        banner(this, board.bounds, at, byHuman ? text.enemyShipSunk(name) : text.ownShipSunk(name), byHuman ? 'good' : 'bad');
      } else {
        explosion(this, at, cellSize);
        shake(this, tokens.motion.hitShake, 160);
        callout(this, at, cellSize, text.hitCallout, colors.accentText);
      }
    }
    this.refresh();

    // Surrendering mid-flight has already ended the game and queued the results screen.
    if (this.state.endReason === 'surrender') return;
    if (this.state.winner) this.finishGame();
    else if (this.state.turn === COMPUTER) this.scheduleComputer();
    else {
      this.time.delayedCall(tokens.timings.impactPauseMs, () => {
        this.busy = false;
        this.aim(this.input.activePointer);
      });
    }
  }

  /**
   * Short pause so the final "You sank my …!" (or the revealed enemy fleet after a surrender) can be
   * seen, then the game-over screen (SPEC §5.3, §5.4).
   */
  private finishGame(): void {
    const state = this.state;
    if (!state?.winner || !state.endReason) return;
    stopMusic(this);
    const result: GameOver = {
      mode: state.mode,
      winner: state.winner,
      endReason: state.endReason,
      stats: { player1: statsFor(state, 'player1'), player2: statsFor(state, 'player2') },
    };
    const delay = state.endReason === 'surrender' ? tokens.timings.surrenderRevealMs : tokens.timings.gameOverDelayMs;
    this.time.delayedCall(delay, () => goTo(this, 'GameOver', { result }));
  }

  /** Brings the boards, fleet strips and status lines up to date with the state. */
  private refresh(): void {
    if (!this.state || !this.ui) return;
    const { hud, target, ocean, targetRoster, oceanRoster } = this.ui;
    const { text } = activeTheme();
    const view = viewFor(this.state, HUMAN);
    target.update(targetBoard(view));
    ocean.update(oceanBoard(view));
    targetRoster.update(enemyFleetStatus(view));
    oceanRoster?.update(ownFleetStatus(view));
    const tally = (shots: typeof view.incomingShots) => {
      const stats = statsForShots(shots);
      return text.boardTally(stats.shots, stats.hits);
    };
    target.setTally(tally(view.outgoingShots));
    ocean.setTally(tally(view.incomingShots));

    const { winner, endReason, turn } = this.state;
    const surrendered = endReason === 'surrender';
    if (surrendered) hud.setHeadline(text.surrenderedTitle);
    else if (winner) hud.setHeadline(winner === HUMAN ? text.youSankFleet : text.yourFleetSunk, winner === HUMAN ? 'active' : 'danger');
    else hud.setHeadline(turn === HUMAN ? text.yourTurn : text.opponentAiming, turn === HUMAN ? 'active' : 'normal');

    if (surrendered) hud.setDetail(text.surrenderedStatus);
    else hud.setDetail(this.lastOutcome ? shotStatus(this.lastOutcome, HUMAN, text) : text.openingHint);

    // Light the board the next shot will land on; when the game ends, light both.
    target.setActive(winner !== null || turn === HUMAN);
    ocean.setActive(winner !== null || turn === COMPUTER);
    // Surrender is offered only while the game is in progress (SPEC §5.4).
    hud.button.root.setVisible(!winner);
  }
}
