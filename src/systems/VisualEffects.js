import * as THREE from 'three';

const AMBIENT_COUNT = 80;
const MAX_BURSTS = 6;
const BURST_PARTICLES = 14;

/**
 * Pooled particles, death bursts — minimal allocations at runtime.
 */
export class VisualEffects {
  constructor(scene) {
    this.scene = scene;
    this._bursts = [];

    this._initAmbient();
    this._initBurstPool();
  }

  _initAmbient() {
    const positions = new Float32Array(AMBIENT_COUNT * 3);
    const speeds = new Float32Array(AMBIENT_COUNT);

    for (let i = 0; i < AMBIENT_COUNT; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 45;
      positions[i * 3 + 1] = Math.random() * 12;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 45;
      speeds[i] = 0.3 + Math.random() * 0.8;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this._ambientPositions = positions;
    this._ambientSpeeds = speeds;

    const mat = new THREE.PointsMaterial({
      color: 0x00f5ff,
      size: 0.12,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });

    this.ambientParticles = new THREE.Points(geo, mat);
    this.scene.add(this.ambientParticles);
  }

  _initBurstPool() {
    for (let b = 0; b < MAX_BURSTS; b++) {
      const positions = new Float32Array(BURST_PARTICLES * 3);
      const velocities = new Float32Array(BURST_PARTICLES * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

      const mat = new THREE.PointsMaterial({
        color: 0xff00aa,
        size: 0.2,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });

      const points = new THREE.Points(geo, mat);
      points.visible = false;
      this.scene.add(points);

      this._bursts.push({
        points,
        positions,
        velocities,
        life: 0,
        maxLife: 0.5,
      });
    }
  }

  /** Cyan burst when enemy exits a door */
  spawnDoorSpawn(x, y, z) {
    const burst = this._bursts.find((b) => b.life <= 0);
    if (!burst) return;

    const y0 = y + 0.3;
    for (let i = 0; i < BURST_PARTICLES; i++) {
      const i3 = i * 3;
      burst.positions[i3] = x;
      burst.positions[i3 + 1] = y0;
      burst.positions[i3 + 2] = z;

      const angle = (i / BURST_PARTICLES) * Math.PI * 2;
      const speed = 1.5 + Math.random() * 2;
      burst.velocities[i3] = Math.cos(angle) * speed;
      burst.velocities[i3 + 1] = 0.5 + Math.random() * 1.5;
      burst.velocities[i3 + 2] = Math.sin(angle) * speed;
    }

    burst.points.material.color.setHex(0x00f5ff);
    burst.points.geometry.attributes.position.needsUpdate = true;
    burst.points.visible = true;
    burst.life = 0.35;
    burst.maxLife = 0.35;
    burst.points.material.opacity = 1;
  }

  spawnDeath(x, y, z) {
    const burst = this._bursts.find((b) => b.life <= 0);
    if (!burst) return;

    const y0 = y + 0.5;
    for (let i = 0; i < BURST_PARTICLES; i++) {
      const i3 = i * 3;
      burst.positions[i3] = x;
      burst.positions[i3 + 1] = y0;
      burst.positions[i3 + 2] = z;

      const angle = (i / BURST_PARTICLES) * Math.PI * 2;
      const speed = 2 + Math.random() * 4;
      burst.velocities[i3] = Math.cos(angle) * speed;
      burst.velocities[i3 + 1] = 1.5 + Math.random() * 3;
      burst.velocities[i3 + 2] = Math.sin(angle) * speed;
    }

    burst.points.geometry.attributes.position.needsUpdate = true;
    burst.points.material.color.setHex(0xff00aa);
    burst.points.visible = true;
    burst.life = burst.maxLife;
    burst.points.material.opacity = 1;
  }

  update(delta) {
    this._updateAmbient(delta);
    this._updateBursts(delta);
  }

  _updateAmbient(delta) {
    const pos = this._ambientPositions;
    const speeds = this._ambientSpeeds;

    for (let i = 0; i < AMBIENT_COUNT; i++) {
      const i3 = i * 3;
      pos[i3 + 1] += speeds[i] * delta;
      pos[i3] += Math.sin(performance.now() * 0.001 + i) * delta * 0.15;

      if (pos[i3 + 1] > 14) {
        pos[i3 + 1] = 0;
        pos[i3] = (Math.random() - 0.5) * 45;
        pos[i3 + 2] = (Math.random() - 0.5) * 45;
      }
    }

    this.ambientParticles.geometry.attributes.position.needsUpdate = true;
  }

  _updateBursts(delta) {
    for (const burst of this._bursts) {
      if (burst.life <= 0) continue;

      burst.life -= delta;
      const t = burst.life / burst.maxLife;

      for (let i = 0; i < BURST_PARTICLES; i++) {
        const i3 = i * 3;
        burst.positions[i3] += burst.velocities[i3] * delta;
        burst.positions[i3 + 1] += burst.velocities[i3 + 1] * delta;
        burst.positions[i3 + 2] += burst.velocities[i3 + 2] * delta;
        burst.velocities[i3 + 1] -= 9 * delta;
      }

      burst.points.geometry.attributes.position.needsUpdate = true;
      burst.points.material.opacity = t;

      if (burst.life <= 0) {
        burst.points.visible = false;
      }
    }
  }
}
