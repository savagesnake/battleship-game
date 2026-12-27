import Phaser from 'phaser';
import { tokens } from '../theme';
import {
  computeLayout,
  computeMenuLayout,
  computePlacementLayout,
  computeResultsLayout,
  shapeFor,
  type Rect,
  type ScreenShape,
} from './boardLayout';

/**
 * The canvas always fills the window at the screen's real pixel density, and each scene's camera zooms
 * so its layout fits. Text and shapes are therefore drawn at full sharpness instead of being stretched.
 */
const pixelRatio = () => Math.min(window.devicePixelRatio || 1, tokens.sizes.maxPixelRatio);

const LAYOUTS = {
  wide: buildLayouts('wide'),
  tall: buildLayouts('tall'),
};

function buildLayouts(shape: ScreenShape) {
  return {
    layout: computeLayout(shape),
    placement: computePlacementLayout(shape),
    menu: computeMenuLayout(shape),
    results: computeResultsLayout(shape),
  };
}

let shape: ScreenShape = 'wide';

/** Layouts for the current window shape. Read them when a scene is created, not at import time. */
export function layouts(): (typeof LAYOUTS)[ScreenShape] {
  return LAYOUTS[shape];
}

/** Canvas pixels per layout unit; text is rasterised at this resolution. */
export function viewZoom(): number {
  const { width, height } = layouts().layout;
  const ratio = pixelRatio();
  return Math.min((window.innerWidth * ratio) / width, (window.innerHeight * ratio) / height);
}

/** The part of the world the window shows, including the space around the layout. */
export function viewRect(): Rect {
  const { layout } = layouts();
  const zoom = viewZoom();
  const width = (window.innerWidth * pixelRatio()) / zoom;
  const height = (window.innerHeight * pixelRatio()) / zoom;
  return { x: (layout.width - width) / 2, y: (layout.height - height) / 2, width, height };
}

export function canvasConfig(): Phaser.Types.Core.ScaleConfig {
  shape = shapeFor(window.innerWidth, window.innerHeight);
  const ratio = pixelRatio();
  return {
    mode: Phaser.Scale.NONE,
    width: Math.round(window.innerWidth * ratio),
    height: Math.round(window.innerHeight * ratio),
    zoom: 1 / ratio,
  };
}

/** Points the scene's camera at the current layout. */
export function fitCamera(scene: Phaser.Scene): void {
  const { layout } = layouts();
  scene.cameras.main.setZoom(viewZoom()).centerOn(layout.width / 2, layout.height / 2);
}

/** Data a scene receives when it's rebuilt for a new window size and should keep its state. */
export const RELAYOUT = { relayout: true } as const;

export function isRelayout(data: unknown): boolean {
  return (data as { relayout?: unknown } | undefined)?.relayout === true;
}

/** Resizes the canvas with the window, then rebuilds the open scene once resizing settles. */
export function followWindow(game: Phaser.Game): void {
  let settle: number | undefined;
  window.addEventListener('resize', () => {
    window.clearTimeout(settle);
    settle = window.setTimeout(() => {
      const { width = 0, height = 0, zoom = 1 } = canvasConfig();
      game.scale.setZoom(zoom);
      game.scale.resize(Number(width), Number(height));
      // Phaser leaves an old CSS size in place when the new pixel ratio is 1.
      game.canvas.style.width = `${window.innerWidth}px`;
      game.canvas.style.height = `${window.innerHeight}px`;
      game.scale.refresh();
      for (const scene of game.scene.getScenes(true)) {
        if (scene.scene.key !== 'Boot') scene.scene.restart(RELAYOUT);
      }
    }, tokens.timings.fadeMs);
  });
}
