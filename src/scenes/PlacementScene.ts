import Phaser from 'phaser';
import { oceanBoard, startingView } from '../game/boardCells';
import { FLEET } from '../game/fleet';
import { randomFleet, type PlacementError } from '../game/placement';
import {
  hasPlacedShips,
  initialPlacement,
  isReady,
  placeAt,
  previewAt,
  randomizePlacement,
  resetPlacement,
  rotate,
  selectShip,
  type PlacementState,
} from '../game/placementState';
import type { Coord } from '../schemas/coord';
import { GameModeSchema, type GameMode } from '../schemas/gameMode';
import type { GameSetup } from '../schemas/gameSetup';
import { activeTheme } from '../themes/activeTheme';
import { applyThemeBackground } from '../view/applyThemeBackground';
import { cellAt, placementLayout } from '../view/boardLayout';
import { drawButton } from '../view/drawButton';
import { drawConfirmDialog } from '../view/drawConfirmDialog';
import { drawGrid } from '../view/drawGrid';
import { drawPreview } from '../view/drawPreview';
import { drawShipOption, type ShipOptionState } from '../view/drawShipOption';


// Placement screen (SPEC §4.3). Rules live in game/placementState; this scene renders and forwards input.
export class PlacementScene extends Phaser.Scene {
  private mode: GameMode = 'vsComputer';
  private state: PlacementState = initialPlacement();
  private hint = '';
  private hintIsError = false;
  private hovered: Coord | null = null;
  private staticLayer: Phaser.GameObjects.Container | null = null;
  private previewLayer: Phaser.GameObjects.Container | null = null;
  /** "Leave setup?" confirmation; while open, grid input and R are ignored. */
  private dialog: Phaser.GameObjects.Container | null = null;

  constructor() {
    super('Placement');
  }

  init(data: unknown): void {
    // Scene data is a boundary between scenes, so validate it rather than trust it.
    const parsed = GameModeSchema.safeParse((data as { mode?: unknown } | undefined)?.mode);
    this.mode = parsed.success ? parsed.data : 'vsComputer';
    // The scene object is reused between visits, so reset everything here.
    this.state = initialPlacement();
    this.hovered = null;
    this.dialog = null;
    this.setHint(null);
  }

  create(): void {
    applyThemeBackground(this);
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.dialog) return;
      this.hovered = cellAt(placementLayout.grid, pointer.x, pointer.y);
      this.redrawPreview();
    });
    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (this.dialog) return;
      const coord = cellAt(placementLayout.grid, pointer.x, pointer.y);
      if (coord) this.onGridClick(coord);
    });
    this.input.keyboard?.on('keydown-R', () => {
      if (!this.dialog) this.applyState(rotate(this.state));
    });
    this.input.keyboard?.on('keydown-ESC', () => this.closeLeaveDialog());
    this.redraw();
  }

  /** Back to the menu before the game starts (SPEC §4.3); confirm only if a placed ship would be lost. */
  private leaveToMenu(): void {
    if (this.dialog) return;
    if (!hasPlacedShips(this.state)) {
      this.scene.start('Menu');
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
      onConfirm: () => this.scene.start('Menu'),
    });
  }

  private closeLeaveDialog(): void {
    this.dialog?.destroy();
    this.dialog = null;
  }

  private onGridClick(coord: Coord): void {
    const { state, error } = placeAt(this.state, coord);
    this.applyState(state, error);
  }

  private applyState(state: PlacementState, error: PlacementError | null = null): void {
    this.state = state;
    this.setHint(error);
    this.redraw();
  }

  private setHint(error: PlacementError | null): void {
    this.hintIsError = error !== null;
    const { text } = activeTheme();
    if (error) this.hint = text.placementErrors[error];
    else this.hint = isReady(this.state) ? text.hintAllPlaced : text.hintDefault;
  }

  private redraw(): void {
    this.staticLayer?.destroy();
    const { grid, pickerRows, buttons, hint, titleButton } = placementLayout;
    const { text, fonts, colors } = activeTheme();
    const objects: Phaser.GameObjects.GameObject[] = [];

    objects.push(
      drawButton(this, {
        ...titleButton,
        size: 'tiny',
        label: text.mainMenu,
        enabled: true,
        onClick: () => this.leaveToMenu(),
      }),
    );

    objects.push(drawGrid(this, grid, text.placementTitle, oceanBoard(startingView(this.state.fleet))));

    FLEET.forEach(({ name }, i) => {
      const row = pickerRows[i];
      if (!row) return;
      const placed = this.state.fleet.some((ship) => ship.name === name);
      const look: ShipOptionState = this.state.selected === name ? 'selected' : placed ? 'placed' : 'available';
      objects.push(drawShipOption(this, row, name, look, () => this.applyState(selectShip(this.state, name))));
    });

    objects.push(
      drawButton(this, {
        ...buttons.rotate,
        size: 'small',
        label: text.rotate(this.state.orientation === 'horizontal' ? '↔' : '↕'),
        enabled: true,
        onClick: () => this.applyState(rotate(this.state)),
      }),
      drawButton(this, {
        ...buttons.randomize,
        size: 'small',
        label: text.randomize,
        enabled: true,
        onClick: () => this.applyState(randomizePlacement(this.state, Math.random)),
      }),
      drawButton(this, {
        ...buttons.reset,
        size: 'small',
        label: text.reset,
        enabled: true,
        onClick: () => this.applyState(resetPlacement()),
      }),
      drawButton(this, {
        ...buttons.ready,
        size: 'small',
        label: text.ready,
        enabled: isReady(this.state),
        onClick: () => this.startBattle(),
      }),
    );

    objects.push(
      this.add
        .text(hint.x, hint.y, this.hint, {
          fontFamily: fonts.family,
          fontSize: fonts.labelSize,
          color: this.hintIsError ? colors.hintError : colors.hint,
        })
        .setOrigin(0.5),
    );

    this.staticLayer = this.add.container(0, 0, objects);
    this.redrawPreview();
  }

  private redrawPreview(): void {
    this.previewLayer?.destroy();
    this.previewLayer = null;
    if (!this.hovered) return;
    const preview = previewAt(this.state, this.hovered);
    if (preview) this.previewLayer = drawPreview(this, placementLayout.grid, preview);
  }

  private startBattle(): void {
    if (!isReady(this.state)) return;
    const setup: GameSetup = {
      mode: this.mode,
      playerFleet: this.state.fleet,
      // The computer always places randomly (SPEC §4.3); Math.random is injected here at the scene edge.
      computerFleet: randomFleet(Math.random),
    };
    this.scene.start('Battle', { setup });
  }
}
