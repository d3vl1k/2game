import * as THREE from 'three';

/**
 * Single enemy — follows player, deals contact damage.
 */
export class Enemy {
  constructor(meshTemplate, waveMultiplier = 1) {
    this.group = new THREE.Group();
    this.mesh = meshTemplate.clone();
    this.group.add(this.mesh);

    this.radius = 0.5;
    this.speed = 2.5 + waveMultiplier * 0.4;
    this.damage = 8 + waveMultiplier * 2;
    this.hp = 1;
    this.isAlive = true;
    this.attackCooldown = 0;

    this.position = this.group.position;
    this._dir = new THREE.Vector3();
  }

  spawn(x, z) {
    this.position.set(x, 0, z);
    this.isAlive = true;
    this.attackCooldown = 0;
    this.hp = 1;
    this.group.visible = true;
    if (!this._emissiveMats) {
      this._emissiveMats = [];
      this.mesh.traverse((child) => {
        if (child.isMesh && child.material && 'emissiveIntensity' in child.material) {
          this._emissiveMats.push(child.material);
        }
      });
    }
  }

  update(delta, playerPosition, playerRadius) {
    if (!this.isAlive) return;

    this._dir.subVectors(playerPosition, this.position);
    this._dir.y = 0;
    const dist = this._dir.length();

    if (dist > 0.1) {
      this._dir.normalize();
      this.position.x += this._dir.x * this.speed * delta;
      this.position.z += this._dir.z * this.speed * delta;
      this.group.rotation.y = Math.atan2(this._dir.x, this._dir.z);
    }

    // Pulse emissive feel on materials
    if (this._emissiveMats) {
      const pulse = 0.4 + Math.sin(performance.now() * 0.008 + this.position.x) * 0.2;
      for (let i = 0; i < this._emissiveMats.length; i++) {
        this._emissiveMats[i].emissiveIntensity = pulse;
      }
    }

    if (this.attackCooldown > 0) {
      this.attackCooldown -= delta;
    }

    return dist < playerRadius + this.radius + 0.2 && this.attackCooldown <= 0;
  }

  kill() {
    this.isAlive = false;
    this.group.visible = false;
  }
}

/**
 * Factory for enemy mesh template (shared geometry/material).
 */
export async function createEnemyTemplate(assetLoader) {
  const model = await assetLoader.loadModel('assets/enemies/enemy.glb');
  if (model) {
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    if (size.y > 0) model.scale.multiplyScalar(1.2 / size.y);
    const box2 = new THREE.Box3().setFromObject(model);
    model.position.y = -box2.min.y;
    return model;
  }

  const geo = new THREE.SphereGeometry(0.5, 16, 16);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xff0066,
    emissive: 0xff00aa,
    emissiveIntensity: 0.7,
    metalness: 0.5,
    roughness: 0.3,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.5;
  mesh.castShadow = true;
  // Wrap in group so Enemy.clone() behavior matches GLB groups
  const group = new THREE.Group();
  group.add(mesh);
  return group;
}
