import type { PlayerView } from '../schemas/playerView';
import type { ShipName } from '../schemas/ship';
import { FLEET } from './fleet';
import { isSunk } from './sunk';

export interface ShipStatus {
  name: ShipName;
  sunk: boolean;
}

/** Which of the player's own ships are still afloat, in fleet order. */
export function ownFleetStatus(view: PlayerView): ShipStatus[] {
  return FLEET.map(({ name }) => {
    const ship = view.fleet.find((placed) => placed.name === name);
    return { name, sunk: ship !== undefined && isSunk(ship, view.incomingShots) };
  });
}

/** Which enemy ships the player has sunk. Uses only announced sinkings, so it gives nothing else away. */
export function enemyFleetStatus(view: PlayerView): ShipStatus[] {
  return FLEET.map(({ name }) => ({ name, sunk: view.sunkEnemyShips.some((ship) => ship.name === name) }));
}
