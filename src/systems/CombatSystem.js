import { CollisionSystem } from './CollisionSystem.js';

const PULSE_RADIUS = 2.8;
const PULSE_RADIUS_SQ = PULSE_RADIUS * PULSE_RADIUS;
const PULSE_INTERVAL = 0.75;
const PULSE_DAMAGE = 1;

/**
 * Combat — enemy contact damage + player neon pulse AoE.
 */
export class CombatSystem {
  constructor() {
    this.pulseTimer = 0;
    this.pulseActive = false;
  }

  update(delta, player, enemies, onEnemyKilled, onPlayerHit) {
    this.pulseTimer -= delta;
    if (this.pulseTimer <= 0) {
      this.pulseTimer = PULSE_INTERVAL;
      this.pulseActive = true;
    } else {
      this.pulseActive = false;
    }

    const px = player.position.x;
    const pz = player.position.z;

    for (const enemy of enemies) {
      if (!enemy.isAlive) continue;

      const ex = enemy.position.x;
      const ez = enemy.position.z;

      // Player pulse attack
      if (this.pulseActive) {
        const distSq = CollisionSystem.distanceSq(px, pz, ex, ez);
        if (distSq < PULSE_RADIUS_SQ) {
          enemy.kill();
          onEnemyKilled(enemy);
          continue;
        }
      }

      // Enemy contact damage
      const hit = enemy.update(delta, player.position, player.radius);
      if (hit) {
        enemy.attackCooldown = 1;
        onPlayerHit(enemy.damage);
      }
    }
  }

  reset() {
    this.pulseTimer = 0;
    this.pulseActive = false;
  }
}
