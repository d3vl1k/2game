import * as THREE from 'three';

/**
 * Ambient + directional + neon accents with subtle animation.
 */
export class Lights {
  constructor(scene) {
    this._time = 0;

    this.hemisphere = new THREE.HemisphereLight(0x223355, 0x0a0515, 0.55);
    scene.add(this.hemisphere);

    this.ambient = new THREE.AmbientLight(0x2a3355, 0.25);
    scene.add(this.ambient);

    this.directional = new THREE.DirectionalLight(0xaaccff, 1.35);
    this.directional.position.set(15, 25, 10);
    this.directional.castShadow = true;
    // 1024 shadow map — balance quality / FPS
    this.directional.shadow.mapSize.set(1024, 1024);
    this.directional.shadow.camera.near = 0.5;
    this.directional.shadow.camera.far = 70;
    this.directional.shadow.camera.left = -28;
    this.directional.shadow.camera.right = 28;
    this.directional.shadow.camera.top = 28;
    this.directional.shadow.camera.bottom = -28;
    this.directional.shadow.bias = -0.0004;
    scene.add(this.directional);
    scene.add(this.directional.target);

    this.neonCyan = new THREE.PointLight(0x00f5ff, 2.2, 45);
    this.neonCyan.position.set(-12, 5, -12);
    scene.add(this.neonCyan);

    this.neonMagenta = new THREE.PointLight(0xff00aa, 1.8, 45);
    this.neonMagenta.position.set(12, 5, 12);
    scene.add(this.neonMagenta);

    this.rim = new THREE.PointLight(0x9d4edd, 0.9, 35);
    this.rim.position.set(0, 8, -15);
    scene.add(this.rim);
  }

  update(playerPosition, delta) {
    this._time += delta;

    this.directional.position.set(
      playerPosition.x + 14,
      24,
      playerPosition.z + 8
    );
    this.directional.target.position.copy(playerPosition);
    this.directional.target.updateMatrixWorld();

    const pulse = 0.15 * Math.sin(this._time * 2);
    this.neonCyan.intensity = 2.2 + pulse;
    this.neonMagenta.intensity = 1.8 - pulse * 0.5;

    this.neonCyan.position.x = playerPosition.x - 12;
    this.neonCyan.position.z = playerPosition.z - 10;
    this.neonMagenta.position.x = playerPosition.x + 12;
    this.neonMagenta.position.z = playerPosition.z + 10;
    this.rim.position.set(playerPosition.x, 9, playerPosition.z - 14);
  }
}
