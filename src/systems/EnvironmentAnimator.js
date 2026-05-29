/**
 * Animated neon props + subtle fog pulse — cheap per-frame updates.
 */
export class EnvironmentAnimator {
  constructor(scene, props = []) {
    this.scene = scene;
    this.props = props;
    this._emissiveRefs = [];
    this._time = 0;
    this._baseFogDensity = scene.fog?.density ?? 0.028;

    for (const prop of props) {
      if (prop.type === 'door') {
        prop.baseScaleX = prop.object.scale.x;
        prop.baseScaleY = prop.object.scale.y;
        prop.baseScaleZ = prop.object.scale.z;
      }
      prop.object.traverse((child) => {
        if (child.isMesh && child.material) {
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          for (const mat of mats) {
            if (mat.emissive) {
              const base = mat.emissiveIntensity ?? 0.5;
              this._emissiveRefs.push({
                mat,
                base,
                doorObj: prop.type === 'door' ? prop.object : null,
              });
            }
          }
        }
      });
    }
  }

  update(delta) {
    this._time += delta;

    for (const prop of this.props) {
      const obj = prop.object;
      if (prop.type === 'bob') {
        obj.position.y = Math.sin(this._time * prop.speed + prop.phase) * 0.08;
        obj.rotation.y += delta * 0.15;
      } else if (prop.type === 'flicker' && prop.baseScale) {
        const s = prop.baseScale * (1 + Math.sin(this._time * prop.speed + prop.phase) * 0.04);
        obj.scale.set(s, s, s);
      } else if (prop.type === 'door') {
        const pulse = obj.userData.spawnPulse || 0;
        if (pulse > 0) {
          obj.userData.spawnPulse = Math.max(0, pulse - delta);
          const open = 1 + (pulse / 0.45) * 0.06;
          if (prop.baseScaleX) {
            obj.scale.set(prop.baseScaleX * open, prop.baseScaleY, prop.baseScaleZ * open);
          }
        } else if (prop.baseScaleX) {
          obj.scale.set(prop.baseScaleX, prop.baseScaleY, prop.baseScaleZ);
        }
      }
    }

    for (let i = 0; i < this._emissiveRefs.length; i++) {
      const ref = this._emissiveRefs[i];
      const { mat, base } = ref;
      let mult = 0.75 + Math.sin(this._time * 2.2 + i * 0.5) * 0.25;
      if (ref.doorObj?.userData.spawnPulse > 0) {
        mult += (ref.doorObj.userData.spawnPulse / 0.45) * 1.2;
      }
      mat.emissiveIntensity = base * mult;
    }

    if (this.scene.fog) {
      this.scene.fog.density =
        this._baseFogDensity + Math.sin(this._time * 0.4) * 0.004;
    }
  }
}
