import * as THREE from 'three';

const WALK_SPEED = 6;
const SPRINT_SPEED = 11;
const ROTATION_SPEED = 12;

/**
 * Player entity — movement, HP, visual mesh.
 */
export class Player {
  constructor() {
    this.group = new THREE.Group();
    this.mesh = null;
    this.radius = 0.6;
    this.maxHp = 100;
    this.hp = 100;
    this.isAlive = true;

    this.position = this.group.position;
    this.rotationY = 0;
    this._moveDir = new THREE.Vector3();
    this._velocity = new THREE.Vector3();
    this.invincibleTimer = 0;
  }

  async load(assetLoader) {
    const model = await assetLoader.loadModel('assets/player/player.glb');
    if (model) {
      model.scale.setScalar(1);
      this._fitModel(model, 1.8);
      this.mesh = model;
    } else {
      this.mesh = this._createFallbackMesh();
    }
    this.group.add(this.mesh);
    this.group.position.set(0, 0, 0);
  }

  _fitModel(model, targetHeight) {
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    if (size.y > 0) {
      const scale = targetHeight / size.y;
      model.scale.multiplyScalar(scale);
    }
    const box2 = new THREE.Box3().setFromObject(model);
    model.position.y = -box2.min.y;
  }

  _createFallbackMesh() {
    const geo = new THREE.BoxGeometry(0.8, 1.6, 0.8);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x00aaff,
      emissive: 0x00f5ff,
      emissiveIntensity: 0.6,
      metalness: 0.7,
      roughness: 0.2,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.y = 0.8;
    mesh.castShadow = true;
    return mesh;
  }

  update(delta, input, mapBounds) {
    if (!this.isAlive) return;

    if (this.invincibleTimer > 0) {
      this.invincibleTimer -= delta;
      if (this.mesh) {
        this.mesh.visible = Math.floor(this.invincibleTimer * 10) % 2 === 0;
      }
    } else if (this.mesh) {
      this.mesh.visible = true;
    }

    input.getMoveDirection(this._moveDir);
    const hasInput = this._moveDir.x !== 0 || this._moveDir.z !== 0;

    const speed = input.keys.sprint ? SPRINT_SPEED : WALK_SPEED;

    if (hasInput) {
      this.rotationY = Math.atan2(this._moveDir.x, this._moveDir.z);
      const targetVelX = this._moveDir.x * speed;
      const targetVelZ = this._moveDir.z * speed;
      const smooth = 1 - Math.exp(-10 * delta);
      this._velocity.x += (targetVelX - this._velocity.x) * smooth;
      this._velocity.z += (targetVelZ - this._velocity.z) * smooth;
    } else {
      const damp = 1 - Math.exp(-12 * delta);
      this._velocity.x *= 1 - damp;
      this._velocity.z *= 1 - damp;
    }

    this.position.x += this._velocity.x * delta;
    this.position.z += this._velocity.z * delta;

    // Map bounds clamp
    const limit = mapBounds - this.radius;
    this.position.x = THREE.MathUtils.clamp(this.position.x, -limit, limit);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -limit, limit);

    // Smooth rotation toward movement direction
    const currentRot = this.group.rotation.y;
    let diff = this.rotationY - currentRot;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.group.rotation.y = currentRot + diff * (1 - Math.exp(-ROTATION_SPEED * delta));

    // Bob animation for fallback cube only
    if (this.mesh?.isMesh && hasInput) {
      this.mesh.position.y = 0.8 + Math.sin(performance.now() * 0.01) * 0.05;
    }
  }

  takeDamage(amount) {
    if (!this.isAlive || this.invincibleTimer > 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.invincibleTimer = 0.8;
    if (this.hp <= 0) {
      this.hp = 0;
      this.isAlive = false;
    }
  }

  healFull() {
    this.hp = this.maxHp;
    this.isAlive = true;
    this.invincibleTimer = 1;
  }

  reset() {
    this.position.set(0, 0, 0);
    this._velocity.set(0, 0, 0);
    this.rotationY = 0;
    this.group.rotation.y = 0;
    this.healFull();
  }
}
