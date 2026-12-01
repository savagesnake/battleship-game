import { BACKGROUND_PATH } from '../themes/assets';

/**
 * Puts the background art behind the whole browser window (SPEC §8). The body's theme colour stays
 * underneath, so if the image is missing the page simply shows that colour.
 */
export function applyPageBackground(): void {
  const { style } = document.body;
  style.backgroundImage = `url("${BACKGROUND_PATH}")`;
  style.backgroundSize = 'cover';
  style.backgroundPosition = 'center';
  style.backgroundRepeat = 'no-repeat';
  style.backgroundAttachment = 'fixed';
}
