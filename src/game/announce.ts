import type { PlayerId } from '../schemas/game';
import { formatCoord } from './coordLabel';
import type { ShotOutcome } from './game';

/** The defender's announcement, worded as in SPEC §5.2. */
export function announce(outcome: ShotOutcome): string {
  if (outcome.result === 'miss') return 'Miss';
  return outcome.sunk ? `You sank my ${outcome.ship}!` : `Hit — ${outcome.ship}`;
}

/** Who fired where, from the viewer's side: "You fired at B7" / "Computer fired at C5". */
export function describeShot(outcome: ShotOutcome, viewer: PlayerId, opponentName: string): string {
  const who = outcome.shooter === viewer ? 'You' : opponentName;
  return `${who} fired at ${formatCoord(outcome.coord)}`;
}

/** One status line: "You fired at B7: Hit — Cruiser". */
export function shotStatus(outcome: ShotOutcome, viewer: PlayerId, opponentName: string): string {
  return `${describeShot(outcome, viewer, opponentName)}: ${announce(outcome)}`;
}
