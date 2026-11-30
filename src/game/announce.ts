import type { PlayerId } from '../schemas/game';
import type { ShipName } from '../schemas/ship';
import { formatCoord } from './coordLabel';
import type { ShotOutcome } from './game';

/**
 * Wording for shot announcements. Supplied by the active theme as plain data, so game logic stays
 * free of UI state while each theme can phrase things its own way.
 */
export interface AnnounceText {
  shipNames: Readonly<Record<ShipName, string>>;
  miss: string;
  hit: (ship: string) => string;
  sunk: (ship: string) => string;
  youFired: (coord: string) => string;
  opponentFired: (coord: string) => string;
}

/** The defender's announcement (SPEC §5.2), e.g. "Miss", "Hit — Cruiser", "You sank my Cruiser!". */
export function announce(outcome: ShotOutcome, text: AnnounceText): string {
  if (outcome.result === 'miss') return text.miss;
  const ship = text.shipNames[outcome.ship];
  return outcome.sunk ? text.sunk(ship) : text.hit(ship);
}

/** Who fired where, from the viewer's side, e.g. "You fired at B7". */
export function describeShot(outcome: ShotOutcome, viewer: PlayerId, text: AnnounceText): string {
  const coord = formatCoord(outcome.coord);
  return outcome.shooter === viewer ? text.youFired(coord) : text.opponentFired(coord);
}

/** One status line, e.g. "You fired at B7: Hit — Cruiser". */
export function shotStatus(outcome: ShotOutcome, viewer: PlayerId, text: AnnounceText): string {
  return `${describeShot(outcome, viewer, text)}: ${announce(outcome, text)}`;
}
