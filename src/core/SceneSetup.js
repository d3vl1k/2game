import * as THREE from 'three';

/**
 * Scene with cyberpunk fog and dark background.
 */
export class SceneSetup {
  constructor() {
    this.instance = new THREE.Scene();
    this.instance.background = new THREE.Color(0x04040c);
    this.instance.fog = new THREE.FogExp2(0x08061a, 0.026);
  }
}
