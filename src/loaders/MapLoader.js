import * as THREE from 'three';

const BOOMBOX_URL = 'assets/textures/neon_boombox.glb';
const SIGN_URL = 'assets/textures/neon_open_sign.glb';
const DOOR_URL = 'assets/textures/medieval__sci-fi_door.glb';

/**
 * Loads map.glb or builds procedural fallback arena + neon props.
 */
export class MapLoader {
  constructor(assetLoader) {
    this.assetLoader = assetLoader;
  }

  async load(scene) {
    let mapRoot = null;
    let bounds = 22;
    let isProcedural = false;

    const model = await this.assetLoader.loadModel('assets/map/map.glb');
    if (model) {
      model.position.set(0, 0, 0);
      scene.add(model);
      mapRoot = model;
    } else {
      const fallback = this._createFallbackMap(scene);
      mapRoot = fallback.mesh;
      bounds = fallback.bounds;
      isProcedural = true;
    }

    const { props, spawnPoints } = await this._loadEnvironment(scene, bounds);
    return { mesh: mapRoot, bounds, isProcedural, props, spawnPoints };
  }

  async _loadEnvironment(scene, bounds) {
    const props = [];
    const spawnPoints = await this._loadDoors(scene, bounds, props);

    await this._loadNeonProps(scene, bounds, props);
    return { props, spawnPoints };
  }

  /**
   * Sci-fi doors on arena edges — enemy spawn points in front of each door.
   */
  async _loadDoors(scene, bounds, props) {
    const spawnPoints = [];
    let doorTpl = await this.assetLoader.loadModel(DOOR_URL);
    if (!doorTpl) {
      doorTpl = await this.assetLoader.loadModel('assets/textures/medieval_sci-fi_door.glb');
    }

    if (!doorTpl) {
      return this._fallbackSpawnPoints(bounds);
    }

    this.assetLoader.fitToGround(doorTpl, 3.8);

    const placements = [
      { x: 0, z: -bounds, ry: Math.PI },
      { x: 0, z: bounds, ry: 0 },
      { x: -bounds, z: 0, ry: -Math.PI / 2 },
      { x: bounds, z: 0, ry: Math.PI / 2 },
    ];

    const spawnDist = 2.8;

    for (let i = 0; i < placements.length; i++) {
      const p = placements[i];
      const door = doorTpl.clone(true);
      door.position.set(p.x, 0, p.z);
      door.rotation.y = p.ry;
      scene.add(door);

      const dirX = -Math.sin(p.ry);
      const dirZ = -Math.cos(p.ry);

      spawnPoints.push({
        x: p.x + dirX * spawnDist,
        z: p.z + dirZ * spawnDist,
        door,
        id: i,
      });

      props.push({
        object: door,
        type: 'door',
        phase: i * 1.1,
        speed: 3,
      });
    }

    return spawnPoints;
  }

  _fallbackSpawnPoints(bounds) {
    const placements = [
      { x: 0, z: -bounds + 3 },
      { x: 0, z: bounds - 3 },
      { x: -bounds + 3, z: 0 },
      { x: bounds - 3, z: 0 },
    ];
    return placements.map((p, id) => ({ ...p, door: null, id }));
  }

  async _loadNeonProps(scene, bounds, props) {
    const boomboxTpl = await this.assetLoader.loadModel(BOOMBOX_URL);
    const signTpl = await this.assetLoader.loadModel(SIGN_URL);

    if (boomboxTpl) {
      this.assetLoader.fitToGround(boomboxTpl, 1.4);
      for (let i = 0; i < 8; i++) {
        const bb = boomboxTpl.clone(true);
        const angle = (i / 8) * Math.PI * 2;
        const r = 14;
        bb.position.set(Math.cos(angle) * r, 0, Math.sin(angle) * r);
        bb.rotation.y = angle + Math.PI;
        scene.add(bb);
        props.push({
          object: bb,
          type: 'bob',
          phase: i * 0.7,
          speed: 1.2,
        });
      }
    }

    if (signTpl) {
      this.assetLoader.fitToGround(signTpl, 5);
      const signPlacements = [
        { x: 0, z: -(bounds + 6), ry: 0, scale: 2.2 },
        { x: 0, z: bounds + 6, ry: Math.PI, scale: 2.2 },
        { x: -(bounds + 6), z: 0, ry: Math.PI / 2, scale: 1.9 },
        { x: bounds + 6, z: 0, ry: -Math.PI / 2, scale: 1.9 },
      ];
      for (let i = 0; i < signPlacements.length; i++) {
        const p = signPlacements[i];
        const sign = signTpl.clone(true);
        sign.scale.multiplyScalar(p.scale / 5);
        sign.position.set(p.x, 0, p.z);
        sign.rotation.y = p.ry;
        scene.add(sign);
        props.push({
          object: sign,
          type: 'flicker',
          phase: i * 1.3,
          speed: 2.5 + i * 0.2,
          baseScale: sign.scale.x,
        });
      }
    }

  }

  _createFallbackMap(scene) {
    const group = new THREE.Group();
    const bounds = 22;

    const groundGeo = new THREE.PlaneGeometry(50, 50, 16, 16);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x0a0a18,
      emissive: 0x110033,
      emissiveIntensity: 0.4,
      metalness: 0.6,
      roughness: 0.4,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);

    const gridHelper = new THREE.GridHelper(50, 25, 0x00f5ff, 0x1a1a3a);
    gridHelper.position.y = 0.02;
    group.add(gridHelper);

    scene.add(group);
    return { mesh: group, bounds };
  }
}
