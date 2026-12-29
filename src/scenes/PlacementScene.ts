import Phaser from 'phaser';
import { preloadMusic } from '../audio/music';
import { playSound } from '../audio/playSound';
import type { SoundName } from '../audio/sounds';
import { oceanBoard, startingView } from '../game/boardCells';
import { FLEET } from '../game/fleet';
import { randomFleet, type PlacementError } from '../game/placement';
import {
  clickCell,
  hasPlacedShips,
  initialPlacement,
  isReady,
  previewAt,
  randomizePlacement,
  resetPlacement,
  rotate,
  selectShip,
  shipAt,
  type PlacementState,
} from '../game/placementState';
import type { Coord } from '../schemas/coord';
import { GameModeSchema, type GameMode } from '../schemas/gameMode';
import type { GameSetup } from '../schemas/gameSetup';
import type { ShipName } from '../schemas/ship';
import { activeTheme } from '../themes/activeTheme';
import { cellAt } from '../view/boardLayout';
import { drawButton, type ButtonView } from '../view/drawButton';
import { drawConfirmDialog } from '../view/drawConfirmDialog';
import { drawPreview } from '../view/drawPreview';
import { drawShipRow, type ShipRowView } from '../view/drawShipRow';
import { GridView } from '../view/gridView';
import { createHud, type HudView } from '../view/hud';
import { enterInTurn, goTo, openScene } from '../view/transition';
import { isRelayout, layouts } from '../view/viewport';

interface PlacementUi {
  hud: HudView;
  grid: GridView;
  rows: Map<ShipName, ShipRowView>;
  rotate: ButtonView;
  ready: ButtonView;
}

// Placement screen (SPEC §4.3). Rules live in game/placementState; this scene renders and forwards input.
export class PlacementScene extends Phaser.Scene {
  private mode: GameMode = 'vsComputer';
  private state: PlacementState = initialPlacement();
  private error: PlacementError | null = null;
  private hovered: Coord | null = null;
  private animateIn = true;
  private ui: PlacementUi | null = null;
  private preview: Phaser.GameObjects.Container | null = null;
  /** "Leave setup?" confirmation; while open, grid input and R are ignored. */
  private dialog: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('Placement');
  }

  init(data: unknown): void {
    this.animateIn = !isRelayout(data);
    this.hovered = null;
    this.dialog = null;
    this.preview = null;
    this.error = null;
    // A window resize rebuilds the screen but keeps the ships already placed.
    if (!this.animateIn) return;
    // Scene data is a boundary between scenes, so validate it rather than trust it.
    const parsed = GameModeSchema.safeParse((data as { mode?: unknown } | undefined)?.mode);
    this.mode = parsed.success ? parsed.data : 'vsComputer';
    // The scene object is reused between visits, so reset it here.
    this.state = initialPlacement();
  }

  create(): void {
    openScene(this, 'dim', { instant: !this.animateIn });
    preloadMusic(this);
    const { text } = activeTheme();
    const { grid, pickerRows, buttons } = layouts().placement;

    const hud = createHud(this, { label: text.mainMenu, onClick: () => this.leaveToMenu() });
    hud.setHeadline(text.placementTitle);
    const rows = new Map<ShipName, ShipRowView>();
    FLEET.forEach(({ name }, i) => {
      const row = pickerRows[i];
      if (row) rows.set(name, drawShipRow(this, row, name, () => this.applyState(selectShip(this.state, name))));
    });
    const button = (key: keyof typeof buttons, label: string, onClick: () => void, sound?: SoundName) =>
      drawButton(this, { ...buttons[key], label, onClick, sound, variant: key === 'ready' ? 'primary' : 'secondary', enabled: key !== 'ready' });
    const rotateButton = button('rotate', text.rotate('↔'), () => this.applyState(rotate(this.state)), 'rotate');
    const randomizeButton = button('randomize', text.randomize, () => this.applyState(randomizePlacement(this.state, Math.random)), 'place');
    const resetButton = button('reset', text.reset, () => this.applyState(resetPlacement()));
    const readyButton = button('ready', text.ready, () => this.startBattle());
    this.ui = { hud, grid: new GridView(this, grid), rows, rotate: rotateButton, ready: readyButton };

    if (this.animateIn) {
      const groups = [...rows.values(), rotateButton, randomizeButton, resetButton, readyButton].map((view) => view.root);
      enterInTurn(this, groups, layouts().layout.shape === 'wide' ? { x: 36 } : { y: 24 });
    }

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.dialog) return;
      const next = cellAt(grid, pointer.worldX, pointer.worldY);
      if (next?.row === this.hovered?.row && next?.col === this.hovered?.col) return;
      this.hovered = next;
      this.redrawPreview();
    });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.dialog) return;
      const coord = cellAt(grid, pointer.worldX, pointer.worldY);
      if (!coord) return;
      const { state, error } = clickCell(this.state, coord);
      if (error) playSound(this, 'invalid');
      else if (state.fleet.length > this.state.fleet.length) playSound(this, 'place');
      else if (state !== this.state) playSound(this, 'click');
      this.applyState(state, error);
    });
    this.input.keyboard?.on('keydown-R', () => {
      if (this.dialog) return;
      playSound(this, 'rotate');
      this.applyState(rotate(this.state));
    });
    this.input.keyboard?.on('keydown-ESC', () => this.closeLeaveDialog());
    this.refresh();
  }

  /** Back to the menu before the game starts (SPEC §4.3); confirm only if a placed ship would be lost. */
  private leaveToMenu(): void {
    if (this.dialog) return;
    if (!hasPlacedShips(this.state)) {
      goTo(this, 'Menu');
      return;
    }
    const { text } = activeTheme();
    this.hovered = null;
    this.redrawPreview();
    this.dialog = drawConfirmDialog(this, {
      title: text.leaveSetupTitle,
      body: text.leaveSetupBody,
      cancelLabel: text.stay,
      confirmLabel: text.leave,
      onCancel: () => this.closeLeaveDialog(),
      onConfirm: () => goTo(this, 'Menu'),
    });
  }

  private closeLeaveDialog(): void {
    this.dialog?.destroy();
    this.dialog = null;
  }

  private applyState(state: PlacementState, error: PlacementError | null = null): void {
    this.state = state;
    this.error = error;
    this.refresh();
  }

  private refresh(): void {
    if (!this.ui) return;
    const { text } = activeTheme();
    const { hud, grid, rows, rotate: rotateButton, ready } = this.ui;
    const readyNow = isReady(this.state);
    if (this.error) hud.setDetail(text.placementErrors[this.error], 'danger');
    else hud.setDetail(readyNow ? text.hintAllPlaced : text.hintDefault);
    grid.update(oceanBoard(startingView(this.state.fleet)));
    for (const [name, row] of rows) {
      const placed = this.state.fleet.some((ship) => ship.name === name);
      row.setState(this.state.selected === name ? 'selected' : placed ? 'placed' : 'available');
    }
    rotateButton.setLabel(text.rotate(this.state.orientation === 'horizontal' ? '↔' : '↕'));
    ready.setEnabled(readyNow);
    this.redrawPreview();
  }

  private redrawPreview(): void {
    this.preview?.destroy();
    this.preview = null;
    const overShip = this.hovered !== null && !this.state.selected && shipAt(this.state, this.hovered) !== null;
    this.input.setDefaultCursor(overShip ? 'grab' : 'default');
    if (!this.hovered || !this.ui) return;
    const preview = previewAt(this.state, this.hovered);
    if (!preview || !this.state.selected) return;
    const ship = { name: this.state.selected, start: this.hovered, orientation: this.state.orientation };
    this.preview = drawPreview(this, this.ui.grid.grid, preview, ship);
  }

  private startBattle(): void {
    if (!isReady(this.state)) return;
    const setup: GameSetup = {
      mode: this.mode,
      playerFleet: this.state.fleet,
      // The computer always places randomly (SPEC §4.3); Math.random is injected here at the scene edge.
      computerFleet: randomFleet(Math.random),
    };
    this.input.setDefaultCursor('default');
    goTo(this, 'Battle', { setup });
  }
}
