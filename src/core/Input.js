/**
 * Keyboard input state — no allocations per frame.
 */
export class Input {
  constructor() {
    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false,
    };
    this.pausePressed = false;
    this._pauseCooldown = 0;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
  }

  attach() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  detach() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
  }

  _onKeyDown(e) {
    switch (e.code) {
      case 'KeyW': case 'ArrowUp': this.keys.forward = true; break;
      case 'KeyS': case 'ArrowDown': this.keys.backward = true; break;
      case 'KeyA': case 'ArrowLeft': this.keys.left = true; break;
      case 'KeyD': case 'ArrowRight': this.keys.right = true; break;
      case 'ShiftLeft': case 'ShiftRight': this.keys.sprint = true; break;
      case 'Escape':
        if (this._pauseCooldown <= 0) {
          this.pausePressed = true;
          this._pauseCooldown = 0.3;
        }
        break;
      default: break;
    }
  }

  _onKeyUp(e) {
    switch (e.code) {
      case 'KeyW': case 'ArrowUp': this.keys.forward = false; break;
      case 'KeyS': case 'ArrowDown': this.keys.backward = false; break;
      case 'KeyA': case 'ArrowLeft': this.keys.left = false; break;
      case 'KeyD': case 'ArrowRight': this.keys.right = false; break;
      case 'ShiftLeft': case 'ShiftRight': this.keys.sprint = false; break;
      default: break;
    }
  }

  update(delta) {
    if (this._pauseCooldown > 0) {
      this._pauseCooldown -= delta;
    }
    if (this.pausePressed) {
      this.pausePressed = false;
      return true;
    }
    return false;
  }

  getMoveDirection(out) {
    out.x = 0;
    out.z = 0;
    if (this.keys.forward) out.z -= 1;
    if (this.keys.backward) out.z += 1;
    if (this.keys.left) out.x -= 1;
    if (this.keys.right) out.x += 1;
    if (out.x !== 0 || out.z !== 0) {
      const len = Math.hypot(out.x, out.z);
      out.x /= len;
      out.z /= len;
    }
    return out;
  }
}
