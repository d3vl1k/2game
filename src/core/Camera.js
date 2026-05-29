import * as THREE from 'three';

/**
 * Third-person camera — smooth follow, look-at, screen shake.
 */
export class GameCamera {
  constructor() {
    this.instance = new THREE.PerspectiveCamera(
      55,
      window.innerWidth / window.innerHeight,
      0.1,
      200
    );
    this.instance.position.set(0, 8, 12);

    this.offset = new THREE.Vector3(0, 6.5, 11);
    this.lookAtHeight = 1.4;
    this.positionSmoothness = 4.5;
    this.lookSmoothness = 8;

    this._targetPos = new THREE.Vector3();
    this._currentLookAt = new THREE.Vector3();
    this._desiredLookAt = new THREE.Vector3();

    this._shakeAmount = 0;
    this._shakeDuration = 0;
    this._shakeTime = 0;
    this._shakeOffset = new THREE.Vector3();
  }

  resize(aspect) {
    this.instance.aspect = aspect;
    this.instance.updateProjectionMatrix();
  }

  addShake(intensity, duration = 0.25) {
    this._shakeAmount = Math.max(this._shakeAmount, intensity);
    this._shakeDuration = Math.max(this._shakeDuration, duration);
    this._shakeTime = duration;
  }

  _updateShake(delta) {
    if (this._shakeTime <= 0) {
      this._shakeOffset.set(0, 0, 0);
      return;
    }

    this._shakeTime -= delta;
    const t = Math.max(0, this._shakeTime / this._shakeDuration);
    const intensity = this._shakeAmount * t * t;

    this._shakeOffset.set(
      (Math.random() - 0.5) * intensity,
      (Math.random() - 0.5) * intensity * 0.6,
      (Math.random() - 0.5) * intensity
    );

    if (this._shakeTime <= 0) {
      this._shakeAmount = 0;
      this._shakeDuration = 0;
    }
  }

  follow(playerPosition, playerRotationY, delta) {
    this._updateShake(delta);

    const sin = Math.sin(playerRotationY);
    const cos = Math.cos(playerRotationY);

    const desiredX = playerPosition.x - sin * this.offset.z;
    const desiredZ = playerPosition.z - cos * this.offset.z;
    const desiredY = playerPosition.y + this.offset.y;

    this._targetPos.set(desiredX, desiredY, desiredZ);

    const posT = 1 - Math.exp(-this.positionSmoothness * delta);
    this.instance.position.lerp(this._targetPos, posT);
    this.instance.position.add(this._shakeOffset);

    this._desiredLookAt.set(
      playerPosition.x,
      playerPosition.y + this.lookAtHeight,
      playerPosition.z
    );

    if (this._currentLookAt.lengthSq() < 0.01) {
      this._currentLookAt.copy(this._desiredLookAt);
    }

    const lookT = 1 - Math.exp(-this.lookSmoothness * delta);
    this._currentLookAt.lerp(this._desiredLookAt, lookT);
    this.instance.lookAt(this._currentLookAt);
  }

  reset() {
    this._currentLookAt.set(0, this.lookAtHeight, 0);
    this._shakeOffset.set(0, 0, 0);
    this._shakeTime = 0;
  }
}
