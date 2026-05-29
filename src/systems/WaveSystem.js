import { Enemy } from '../entities/Enemy.js';

const MAX_POOL = 40;

/**
 * Wave spawner — enemies emerge from door spawn points.
 */
export class WaveSystem {
  constructor(scene, enemyTemplate) {
    this.scene = scene;
    this.enemyTemplate = enemyTemplate;
    this.pool = [];
    this.activeEnemies = [];
    this.wave = 0;
    this.enemiesRemaining = 0;
    this.spawnTimer = 0;
    this.waveBreakTimer = 0;
    this.state = 'idle'; // idle | spawning | break | active
    this.mapBounds = 22;
    this.spawnPoints = [];
    this._spawnIndex = 0;
    this.onWaveStart = null;
    this.onWaveComplete = null;
    /** @type {((spawnPoint: object) => void)|null} */
    this.onEnemySpawn = null;

    for (let i = 0; i < MAX_POOL; i++) {
      const enemy = new Enemy(enemyTemplate, 1);
      enemy.group.visible = false;
      scene.add(enemy.group);
      this.pool.push(enemy);
    }
  }

  setMapBounds(bounds) {
    this.mapBounds = bounds;
  }

  setSpawnPoints(points) {
    this.spawnPoints = points && points.length > 0 ? points : [];
  }

  startFirstWave() {
    this.wave = 0;
    this.state = 'break';
    this.waveBreakTimer = 1;
  }

  reset() {
    for (const e of this.pool) {
      e.kill();
    }
    this.activeEnemies.length = 0;
    this.wave = 0;
    this.enemiesRemaining = 0;
    this.spawnTimer = 0;
    this.waveBreakTimer = 2;
    this.state = 'break';
    this._spawnIndex = 0;
  }

  _getEnemyFromPool(waveMultiplier) {
    for (const enemy of this.pool) {
      if (!enemy.isAlive && !enemy.group.visible) {
        enemy.speed = 2.5 + waveMultiplier * 0.4;
        enemy.damage = 8 + waveMultiplier * 2;
        return enemy;
      }
    }
    return null;
  }

  _pickSpawnPoint() {
    if (this.spawnPoints.length === 0) {
      return null;
    }
  // Round-robin across doors with slight randomness
    const idx = this._spawnIndex % this.spawnPoints.length;
    this._spawnIndex += 1;
    if (Math.random() < 0.35) {
      return this.spawnPoints[Math.floor(Math.random() * this.spawnPoints.length)];
    }
    return this.spawnPoints[idx];
  }

  _spawnPosition(out) {
    const point = this._pickSpawnPoint();

    if (point) {
      out.x = point.x + (Math.random() - 0.5) * 0.6;
      out.z = point.z + (Math.random() - 0.5) * 0.6;

      if (point.door) {
        point.door.userData.spawnPulse = 0.45;
      }
      if (this.onEnemySpawn) {
        this.onEnemySpawn(point);
      }
      return;
    }

    // Fallback if doors failed to load
    const angle = Math.random() * Math.PI * 2;
    const dist = 18 + Math.random() * 3;
    let x = Math.cos(angle) * dist;
    let z = Math.sin(angle) * dist;
    const limit = this.mapBounds - 2;
    out.x = Math.max(-limit, Math.min(limit, x));
    out.z = Math.max(-limit, Math.min(limit, z));
  }

  _beginWave() {
    this.wave += 1;
    const count = 3 + this.wave * 2;
    this.enemiesRemaining = count;
    this.spawnTimer = 0;
    this.state = 'spawning';
    if (this.onWaveStart) this.onWaveStart(this.wave);
  }

  update(delta) {
    if (this.state === 'break') {
      this.waveBreakTimer -= delta;
      if (this.waveBreakTimer <= 0) {
        this._beginWave();
      }
      return;
    }

    if (this.state === 'spawning') {
      this.spawnTimer -= delta;
      if (this.spawnTimer <= 0 && this.enemiesRemaining > 0) {
        const enemy = this._getEnemyFromPool(this.wave);
        if (enemy) {
          const pos = { x: 0, z: 0 };
          this._spawnPosition(pos);
          enemy.spawn(pos.x, pos.z);
          this.activeEnemies.push(enemy);
          this.enemiesRemaining -= 1;
          this.spawnTimer = Math.max(0.15, 0.5 - this.wave * 0.02);
        }
      }
      if (this.enemiesRemaining <= 0) {
        this.state = 'active';
      }
      return;
    }

    if (this.state === 'active') {
      let alive = 0;
      for (let i = this.activeEnemies.length - 1; i >= 0; i--) {
        if (!this.activeEnemies[i].isAlive) {
          this.activeEnemies.splice(i, 1);
        } else {
          alive++;
        }
      }
      if (alive === 0) {
        this.state = 'break';
        this.waveBreakTimer = 3 - Math.min(2, this.wave * 0.1);
        if (this.onWaveComplete) this.onWaveComplete(this.wave);
      }
    }
  }

  getActiveEnemies() {
    return this.pool.filter((e) => e.isAlive);
  }

  get aliveCount() {
    return this.pool.filter((e) => e.isAlive).length;
  }
}
