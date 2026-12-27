import Phaser from 'phaser';
import type { BoardView } from '../game/boardCells';
import { BOARD_SIZE } from '../game/constants';
import { COLUMN_LABELS, ROW_LABELS } from '../game/coordLabel';
import { shipCells } from '../game/fleet';
import type { Coord } from '../schemas/coord';
import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { assetKey } from '../themes/assets';
import { cellCenter, cellTopLeft, type GridLayout, type Point, type Rect } from './boardLayout';
import { drawOcean } from './drawOcean';
import { drawPeg } from './drawPeg';
import { drawShip } from './drawShip';
import { drawText } from './drawText';
import { reducedMotion } from './motion';
import { hiddenHitCells, isHitHidden } from './pegVisibility';

const { depths, timings, alphas, sizes } = tokens;

/**
 * One titled board: animated water, grid lines, labels, ships and markers (SPEC §3, §8). It stays on
 * screen for the whole scene; `update` compares the new board with what's drawn and only adds or
 * removes the differences, so new ships and markers can animate in while the rest keep moving.
 */
export class GridView {
  readonly bounds: Rect;
  private readonly ships = new Map<string, Phaser.GameObjects.Container>();
  private readonly pegs = new Map<string, Phaser.GameObjects.Container>();
  private readonly shipLayer: Phaser.GameObjects.Container;
  private readonly pegLayer: Phaser.GameObjects.Container;
  private readonly shade: Phaser.GameObjects.Rectangle;
  private readonly frame: Phaser.GameObjects.Graphics;
  private readonly reticle: Phaser.GameObjects.Container;
  private readonly bands: Phaser.GameObjects.Graphics;
  private readonly tally: Phaser.GameObjects.Text;
  private readonly colLabels: Phaser.GameObjects.Text[];
  private readonly rowLabels: Phaser.GameObjects.Text[];
  private hovered: Coord | null = null;
  private smouldering: Point[] = [];
  private drawn = false;

  constructor(
    private readonly scene: Phaser.Scene,
    readonly grid: GridLayout,
    options: { title?: string; oceanOffset?: number } = {},
  ) {
    const { colors } = activeTheme();
    const size = grid.cellSize * BOARD_SIZE;
    this.bounds = { x: grid.originX, y: grid.originY, width: size, height: size };

    drawOcean(scene, this.bounds, grid.cellSize, { offset: options.oceanOffset ?? 0 }).setDepth(depths.board);
    const lines = scene.add.graphics().setDepth(depths.board + 1).lineStyle(1, colors.gridLine, alphas.gridLineAlpha);
    for (let i = 1; i < BOARD_SIZE; i++) {
      const at = i * grid.cellSize;
      lines.lineBetween(grid.originX + at, grid.originY, grid.originX + at, grid.originY + size);
      lines.lineBetween(grid.originX, grid.originY + at, grid.originX + size, grid.originY + at);
    }
    this.bands = scene.add.graphics().setDepth(depths.board + 2);

    const gutter = sizes.labelGutter / 2;
    const label = (x: number, y: number, value: string) =>
      drawText(scene, x, y, value, { size: 'labelSize', color: colors.textMuted }).setDepth(depths.board);
    this.colLabels = COLUMN_LABELS.map((value, col) =>
      label(cellCenter(grid, { row: 0, col }).x, grid.originY - gutter, value),
    );
    this.rowLabels = ROW_LABELS.map((value, row) =>
      label(grid.originX - gutter, cellCenter(grid, { row, col: 0 }).y, value),
    );

    const titleY = grid.titleY + tokens.spacing.sectionTitleHeight / 2;
    if (options.title) {
      drawText(scene, grid.originX, titleY, options.title, { size: 'sectionTitleSize', strong: true, origin: [0, 0.5], shadow: true });
    }
    this.tally = drawText(scene, grid.originX + size, titleY, '', { size: 'labelSize', color: colors.textMuted, origin: [1, 0.5] });

    this.shipLayer = scene.add.container().setDepth(depths.ships);
    this.pegLayer = scene.add.container().setDepth(depths.pegs);
    this.shade = scene.add
      .rectangle(grid.originX, grid.originY, size, size, colors.background, 1)
      .setOrigin(0)
      .setAlpha(0)
      .setDepth(depths.shade);
    this.frame = scene.add.graphics().setDepth(depths.shade + 1);
    this.paintFrame(false);
    this.reticle = this.createReticle();
    this.startSmoke();
  }

  /** Draws what changed. The first call draws everything in place; later additions animate in. */
  update(board: BoardView): void {
    const { scene, grid } = this;
    const { id } = activeTheme();
    const animate = this.drawn;

    const wantedShips = new Set<string>();
    board.ships.forEach((view) => {
      const { name, start, orientation } = view.ship;
      const key = [name, start.row, start.col, orientation, view.sunk, view.revealed].join();
      wantedShips.add(key);
      if (this.ships.has(key)) return;
      const drawnShip = drawShip(scene, grid, view);
      this.ships.set(key, drawnShip);
      this.shipLayer.add(drawnShip);
      if (!animate) return;
      const alpha = drawnShip.alpha;
      // Ships drop onto the water when placed; sunk or revealed ones fade in where they lie.
      const dropped = !view.sunk && !view.revealed;
      scene.tweens.add({
        targets: drawnShip,
        alpha: { from: 0, to: alpha },
        ...(dropped ? { scale: { from: 1.22, to: 1 } } : {}),
        duration: dropped ? timings.fadeMs : timings.enterMs,
        ease: 'Cubic.out',
      });
    });
    this.prune(this.ships, wantedShips);

    // Sunk ships drawn with damaged art show the damage themselves, so their hit markers are left off.
    const hidden = hiddenHitCells(board, (name) => scene.textures.exists(assetKey(id, 'shipSunk', name)));
    const wantedPegs = new Set<string>();
    this.smouldering = [];
    board.cells.forEach((cells, row) =>
      cells.forEach(({ peg }, col) => {
        if (peg === 'none') return;
        if (peg === 'hit') this.smouldering.push(cellCenter(grid, { row, col }));
        if (peg === 'hit' && isHitHidden(hidden, row, col)) return;
        const key = `${row},${col}`;
        wantedPegs.add(key);
        if (this.pegs.has(key)) return;
        const drawnPeg = drawPeg(scene, grid, { row, col }, peg);
        this.pegs.set(key, drawnPeg);
        this.pegLayer.add(drawnPeg);
        if (animate) scene.tweens.add({ targets: drawnPeg, scale: { from: 0, to: 1 }, duration: timings.fadeMs, ease: 'Back.out' });
      }),
    );
    this.prune(this.pegs, wantedPegs);
    this.drawn = true;
  }

  setTally(value: string): void {
    this.tally.setText(value);
  }

  /** The board in play is lit and outlined; the other sits in shade. */
  setActive(active: boolean): void {
    this.paintFrame(active);
    this.scene.tweens.killTweensOf(this.shade);
    this.scene.tweens.add({
      targets: this.shade,
      alpha: active ? 0 : alphas.idleBoardAlpha,
      // Hold the light a moment so the last shot on this board can be read.
      delay: active ? 0 : timings.impactPauseMs,
      duration: timings.enterMs,
    });
  }

  /** Aiming reticle with its row and column picked out; null hides it. */
  setHover(coord: Coord | null): void {
    if (coord?.row === this.hovered?.row && coord?.col === this.hovered?.col) return;
    const { colors } = activeTheme();
    if (this.hovered) {
      this.colLabels[this.hovered.col]?.setColor(colors.textMuted);
      this.rowLabels[this.hovered.row]?.setColor(colors.textMuted);
    }
    const wasHidden = this.hovered === null;
    this.hovered = coord;
    this.bands.clear();
    this.reticle.setVisible(coord !== null);
    if (!coord) return;
    this.colLabels[coord.col]?.setColor(colors.accentText);
    this.rowLabels[coord.row]?.setColor(colors.accentText);
    const { cellSize } = this.grid;
    const corner = cellTopLeft(this.grid, coord);
    this.bands
      .fillStyle(colors.foam, 0.07)
      .fillRect(this.bounds.x, corner.y, this.bounds.width, cellSize)
      .fillRect(corner.x, this.bounds.y, cellSize, this.bounds.height);
    const { x, y } = cellCenter(this.grid, coord);
    this.scene.tweens.killTweensOf(this.reticle);
    if (wasHidden) this.reticle.setPosition(x, y);
    else this.scene.tweens.add({ targets: this.reticle, x, y, duration: 70, ease: 'Sine.out' });
  }

  /** Closes the reticle onto a cell as a shell is fired at it. Call the returned function when it lands. */
  lockOn(coord: Coord): () => void {
    const { x, y } = cellCenter(this.grid, coord);
    const lock = this.createReticle().setPosition(x, y).setVisible(true);
    this.scene.tweens.add({
      targets: lock,
      scale: { from: 2.6, to: 1 },
      angle: { from: 90, to: 0 },
      alpha: { from: 0, to: 1 },
      duration: timings.shellFlightMs * 0.7,
      ease: 'Cubic.out',
    });
    return () => lock.destroy();
  }

  /** Red wash when the player's own ship is hit. */
  flashDamage(): void {
    const { colors } = activeTheme();
    const wash = this.scene.add
      .rectangle(this.bounds.x, this.bounds.y, this.bounds.width, this.bounds.height, colors.previewInvalid, 0.32)
      .setOrigin(0)
      .setDepth(depths.shade);
    this.scene.tweens.add({ targets: wash, alpha: 0, duration: 480, ease: 'Cubic.out', onComplete: () => wash.destroy() });
  }

  private prune(drawn: Map<string, Phaser.GameObjects.Container>, wanted: Set<string>): void {
    for (const [key, object] of drawn) {
      if (wanted.has(key)) continue;
      object.destroy();
      drawn.delete(key);
    }
  }

  private paintFrame(active: boolean): void {
    const { colors } = activeTheme();
    const { x, y, width, height } = this.bounds;
    this.frame.clear();
    if (active) this.frame.lineStyle(7, colors.accent, 0.22).strokeRect(x - 3, y - 3, width + 6, height + 6);
    this.frame.lineStyle(2, active ? colors.accent : colors.edge, active ? 1 : 0.6).strokeRect(x - 1, y - 1, width + 2, height + 2);
  }

  /** Four corner brackets and a centre dot. */
  private createReticle(): Phaser.GameObjects.Container {
    const { colors } = activeTheme();
    const half = this.grid.cellSize / 2;
    const arm = half * 0.55;
    const g = this.scene.add.graphics().lineStyle(2.5, colors.accent, 1);
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        g.lineBetween(sx * half, sy * half, sx * (half - arm), sy * half);
        g.lineBetween(sx * half, sy * half, sx * half, sy * (half - arm));
      }
    }
    g.fillStyle(colors.accent, 1).fillCircle(0, 0, 2.5);
    return this.scene.add.container(0, 0, [g]).setDepth(depths.reticle).setVisible(false);
  }

  /** Smoke rises from every hit cell, from one shared emitter rather than one per cell. */
  private startSmoke(): void {
    if (reducedMotion()) return;
    const { colors } = activeTheme();
    const unit = this.grid.cellSize / 64;
    const smoke = this.scene.add
      .particles(0, 0, 'fx:puff', {
        emitting: false,
        speedX: { min: 3, max: 12 },
        speedY: { min: -20, max: -9 },
        lifespan: { min: 1300, max: 2300 },
        scale: { start: unit * 0.3, end: unit * 1.15 },
        alpha: { start: 0.42, end: 0 },
        tint: colors.smoke,
      })
      .setDepth(depths.smoke);
    this.scene.time.addEvent({
      delay: 70,
      loop: true,
      callback: () => {
        const at = this.smouldering[Phaser.Math.Between(0, this.smouldering.length - 1)];
        if (at) smoke.emitParticleAt(at.x + Phaser.Math.Between(-4, 4), at.y, 1);
      },
    });
  }
}

/** Centres of the cells a ship covers, bow to stern. */
export function shipCellCentres(grid: GridLayout, ship: Parameters<typeof shipCells>[0]): Point[] {
  return shipCells(ship).map((coord) => cellCenter(grid, coord));
}
