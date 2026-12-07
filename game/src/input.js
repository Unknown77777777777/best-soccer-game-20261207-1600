export class InputState {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: 900, y: 360, down: false, rightDown: false };
    this.events = [];
    this.onFirstPlayInput = null;
    this.onAnyInput = null;

    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(key)) {
        event.preventDefault();
      }
      if (!event.repeat) {
        this.events.push({ type: 'keydown', key });
        if (this.onAnyInput) this.onAnyInput();
        if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'q', 'shift'].includes(key)) {
          if (this.onFirstPlayInput) this.onFirstPlayInput('key');
        }
      }
      this.keys.add(key);
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.toLowerCase());
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.down = false;
      this.mouse.rightDown = false;
    });

    canvas.addEventListener('mousemove', (event) => {
      const pos = this.toGameCoords(event);
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
    });
    canvas.addEventListener('mousedown', (event) => {
      const pos = this.toGameCoords(event);
      this.mouse.x = pos.x;
      this.mouse.y = pos.y;
      if (this.onAnyInput) this.onAnyInput();
      if (this.onFirstPlayInput) this.onFirstPlayInput('mouse');
      if (event.button === 0) {
        this.mouse.down = true;
        this.events.push({ type: 'mouseleftdown', x: pos.x, y: pos.y });
      } else if (event.button === 2) {
        this.mouse.rightDown = true;
        this.events.push({ type: 'mouserightdown', x: pos.x, y: pos.y });
      }
    });
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0 && this.mouse.down) {
        this.mouse.down = false;
        this.events.push({ type: 'mouseleftup', x: this.mouse.x, y: this.mouse.y });
      }
      if (event.button === 2) this.mouse.rightDown = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  toGameCoords(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * this.canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * this.canvas.height,
    };
  }

  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    const len = Math.hypot(x, y);
    if (len > 0) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  get sprinting() {
    return this.keys.has('shift');
  }

  drainEvents() {
    const out = this.events;
    this.events = [];
    return out;
  }
}
