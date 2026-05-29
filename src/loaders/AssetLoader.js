import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/**
 * Loads GLB models with fallback to null on failure.
 */
export class AssetLoader {
  constructor() {
    this.gltfLoader = new GLTFLoader();
  }

  /**
   * @param {string} url
   * @returns {Promise<THREE.Group|null>}
   */
  loadModel(url) {
    return new Promise((resolve) => {
      this.gltfLoader.load(
        url,
        (gltf) => {
          const model = gltf.scene;
          model.traverse((child) => {
            if (child.isMesh) {
              child.castShadow = true;
              child.receiveShadow = true;
            }
          });
          resolve(model);
        },
        undefined,
        () => {
          console.warn(`[AssetLoader] Could not load: ${url}`);
          resolve(null);
        }
      );
    });
  }

  /** Scale model to target height and sit on ground (y=0). */
  fitToGround(model, targetHeight = 2) {
    const box = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    box.getSize(size);
    if (size.y > 0) {
      const scale = targetHeight / size.y;
      model.scale.multiplyScalar(scale);
    }
    const grounded = new THREE.Box3().setFromObject(model);
    model.position.y = -grounded.min.y;
  }
}
