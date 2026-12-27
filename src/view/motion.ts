/** True when the player's system asks for less motion: no shaking, parallax or drifting embers. */
export function reducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
