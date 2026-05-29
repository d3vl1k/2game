/**
 * Delegates movement to player with map bounds — keeps systems folder cohesive.
 */
export class MovementSystem {
  update(delta, player, input, mapBounds) {
    player.update(delta, input, mapBounds);
  }
}
