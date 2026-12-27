import type { ThemeId } from '../schemas/theme';
import { tokens } from '../theme';
import { activeTheme, THEMES } from '../themes/activeTheme';
import { reducedMotion } from './motion';

/** `bright` shows the art off (menu); `dim` pushes it back so the boards stand out. */
export type BackdropMood = 'bright' | 'dim';

const layers = new Map<ThemeId, HTMLElement>();

/**
 * Puts each theme's background art behind the whole browser window (SPEC §8), shifting slightly with the
 * pointer for depth. All are loaded up front, so switching themes fades between them without a blank flash.
 * The page's theme colour stays underneath and shows if the image is missing.
 */
export function createBackdrop(): void {
  const { parallaxPx } = tokens.motion;
  for (const { id, assets } of Object.values(THEMES)) {
    const layer = document.createElement('div');
    layer.setAttribute('aria-hidden', 'true');
    Object.assign(layer.style, {
      position: 'fixed',
      // Oversized, so the edges never show while it moves or blurs.
      inset: `${-parallaxPx * 2}px`,
      zIndex: '-1',
      background: `url("${assets.background}") center / cover no-repeat`,
      opacity: id === activeTheme().id ? '1' : '0',
      transition: 'opacity 600ms ease, filter 600ms ease, transform 500ms ease-out',
    });
    document.body.prepend(layer);
    layers.set(id, layer);
  }

  if (reducedMotion()) return;
  window.addEventListener('pointermove', ({ clientX, clientY }) => {
    const x = (0.5 - clientX / window.innerWidth) * 2 * parallaxPx;
    const y = (0.5 - clientY / window.innerHeight) * parallaxPx;
    const transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    for (const layer of layers.values()) layer.style.transform = transform;
  });
}

export function setBackdrop(mood: BackdropMood): void {
  const { id, colors, backdropFilter } = activeTheme();
  document.body.style.backgroundColor = `#${colors.background.toString(16).padStart(6, '0')}`;
  for (const [themeId, el] of layers) el.style.opacity = themeId === id ? '1' : '0';
  const layer = layers.get(id);
  if (!layer) return;
  const base = backdropFilter === 'none' ? '' : `${backdropFilter} `;
  layer.style.filter = `${base}${mood === 'dim' ? 'brightness(0.34) saturate(0.8) blur(5px)' : 'brightness(1) saturate(1) blur(0px)'}`;
}
