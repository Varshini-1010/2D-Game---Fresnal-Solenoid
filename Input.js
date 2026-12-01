// Keyboard + virtual (touch) input. "pressed" holds edge-triggered actions until consumed.
const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  Space: 'jump', KeyW: 'jump', ArrowUp: 'jump',
  ShiftLeft: 'run', ShiftRight: 'run',
  KeyE: 'interact',
  KeyF: 'pulse',
};

export class Input {
  constructor() {
    this.heldCodes = new Set();
    this.virtual = new Set();
    this.pressed = new Set();
    this.enabled = true;
    this._down = this._down.bind(this);
    this._up = this._up.bind(this);
    this._blur = this.releaseAll.bind(this);
  }

  attach() {
    window.addEventListener('keydown', this._down);
    window.addEventListener('keyup', this._up);
    window.addEventListener('blur', this._blur);
  }

  detach() {
    window.removeEventListener('keydown', this._down);
    window.removeEventListener('keyup', this._up);
    window.removeEventListener('blur', this._blur);
    this.releaseAll();
  }

  _down(e) {
    const action = KEYMAP[e.code];
    if (!action) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    e.preventDefault();
    if (!this.enabled) return;
    if (!e.repeat && !this.heldCodes.has(e.code)) this.pressed.add(action);
    this.heldCodes.add(e.code);
  }

  _up(e) {
    if (KEYMAP[e.code]) this.heldCodes.delete(e.code);
  }

  down(action) {
    if (this.virtual.has(action)) return true;
    for (const code of this.heldCodes) if (KEYMAP[code] === action) return true;
    return false;
  }

  consume(action) {
    if (this.pressed.has(action)) {
      this.pressed.delete(action);
      return true;
    }
    return false;
  }

  setVirtual(action, on) {
    if (on) {
      if (!this.virtual.has(action)) this.pressed.add(action);
      this.virtual.add(action);
    } else {
      this.virtual.delete(action);
    }
  }

  clearPressed() {
    this.pressed.clear();
  }

  releaseAll() {
    this.heldCodes.clear();
    this.virtual.clear();
    this.pressed.clear();
  }
}
