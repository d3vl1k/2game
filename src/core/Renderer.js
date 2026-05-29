import * as THREE from 'three';

/**
 * WebGL renderer with shadow mapping and tone mapping for neon look.
 */
export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.instance = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });

    // Cap pixel ratio for stable FPS on high-DPI displays
    this.instance.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.instance.setSize(window.innerWidth, window.innerHeight);
    this.instance.shadowMap.enabled = true;
    this.instance.shadowMap.type = THREE.PCFSoftShadowMap;
    this.instance.outputColorSpace = THREE.SRGBColorSpace;
    this.instance.toneMapping = THREE.ACESFilmicToneMapping;
    this.instance.toneMappingExposure = 1.15;
  }

  resize(width, height) {
    this.instance.setSize(width, height);
  }

  render(scene, camera) {
    this.instance.render(scene, camera);
  }

  get domElement() {
    return this.instance.domElement;
  }
}
