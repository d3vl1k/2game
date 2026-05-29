/**
 * Sphere-based collision helpers — no object allocation.
 */
export class CollisionSystem {
  /**
   * @returns {boolean} overlapping
   */
  static spheresOverlap(ax, az, aRadius, bx, bz, bRadius) {
    const dx = ax - bx;
    const dz = az - bz;
    const minDist = aRadius + bRadius;
    return dx * dx + dz * dz < minDist * minDist;
  }

  static distanceSq(ax, az, bx, bz) {
    const dx = ax - bx;
    const dz = az - bz;
    return dx * dx + dz * dz;
  }
}
