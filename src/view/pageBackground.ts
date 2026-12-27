import { tokens } from '../theme';
import { activeTheme } from '../themes/activeTheme';
import { BACKGROUND_PATH } from '../themes/assets';
import { reducedMotion } from './motion';

/** `bright` shows the art off (menu); `dim` pushes it back so the boards stand out. */
export type BackdropMood = 'bright' | 'dim';

let layer: HTMLElement | null = null;

/**
 * Puts the background art behind the whole browser window (SPEC §8), shifting slightly with the pointer
 * for depth. The page's theme colour stays underneath and shows if the image is missing.
 */
export function createBackdrop(): void {
  const { parallaxPx } = tokens.motion;
  layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  Object.assign(layer.style, {
    position: 'fixed',
    // Oversized, so the edges never show while it moves or blurs.
    inset: `${-parallaxPx * 2}px`,
    zIndex: '-1',
    background: `url("${BACKGROUND_PATH}") center / cover no-repeat`,
    transition: 'filter 600ms ease, transform 500ms ease-out',
  });
  document.body.prepend(layer);

  if (reducedMotion()) return;
  window.addEventListener('pointermove', ({ clientX, clientY }) => {
    if (!layer) return;
    const x = (0.5 - clientX / window.innerWidth) * 2 * parallaxPx;
    const y = (0.5 - clientY / window.innerHeight) * parallaxPx;
    layer.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
  });
}

export function setBackdrop(mood: BackdropMood): void {
  const { colors, backdropFilter } = activeTheme();
  document.body.style.backgroundColor = `#${colors.background.toString(16).padStart(6, '0')}`;
  if (!layer) return;
  const base = backdropFilter === 'none' ? '' : `${backdropFilter} `;
  layer.style.filter = `${base}${mood === 'dim' ? 'brightness(0.34) saturate(0.8) blur(5px)' : 'brightness(1) saturate(1) blur(0px)'}`;
}
