// Keyboard + mouse controls. Holding drives charge/reel; a fresh press is
// the strike. UI clicks are offered to the HUD click zones first, so a
// click on the shop never accidentally casts the rod.

export class Input {
  constructor(canvas, { onAction, onPointer }) {
    this.holding = false;
    this.pressed = false; // edge trigger, cleared by main each frame
    this.lean = 0;
    this.mouseX = 760;
    this.mouseY = 220;
    this.keys = new Set();
    this.onAction = onAction;
    this.onPointer = onPointer;

    const toGame = (event) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left) / rect.width * 1280,
        y: (event.clientY - rect.top) / rect.height * 800,
      };
    };

    canvas.addEventListener('pointermove', (event) => {
      const p = toGame(event);
      this.mouseX = p.x;
      this.mouseY = p.y;
    });
    canvas.addEventListener('pointerdown', (event) => {
      const p = toGame(event);
      this.mouseX = p.x;
      this.mouseY = p.y;
      if (this.onPointer(p.x, p.y)) return; // a HUD button ate the click
      this.holding = true;
      this.pressed = true;
      this.onAction('press');
    });
    window.addEventListener('pointerup', () => { this.holding = false; });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());

    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(key)) {
        event.preventDefault();
      }
      if (event.repeat) return;
      this.keys.add(key);
      this.updateLean();
      if (key === ' ') {
        this.holding = true;
        this.pressed = true;
        this.onAction('press');
      } else if (key >= '1' && key <= '6') this.onAction('spot', Number(key) - 1);
      else if (key === 'l') this.onAction('panel', 'log');
      else if (key === 'b') this.onAction('panel', 'shop');
      else if (key === 'q') this.onAction('panel', 'quests');
      else if (key === 'h') this.onAction('panel', 'help');
      else if (key === 'escape') this.onAction('escape');
      else if (key === 'z') this.onAction('bait', -1);
      else if (key === 'x') this.onAction('bait', 1);
      else if (key === 'm') this.onAction('mute');
      else if (key === 'enter') this.onAction('enter');
      else if (key === 'tab') this.onAction('shopTabNext');
      else if (key === 'arrowup' || key === 'w') this.onAction('up');
      else if (key === 'arrowdown' || key === 's') this.onAction('down');
      else if (key === 'r') this.onAction('reelIn');
    });
    window.addEventListener('keyup', (event) => {
      const key = event.key.toLowerCase();
      this.keys.delete(key);
      this.updateLean();
      if (key === ' ') this.holding = false;
    });
  }

  updateLean() {
    const left = this.keys.has('a') || this.keys.has('arrowleft');
    const right = this.keys.has('d') || this.keys.has('arrowright');
    this.lean = (right ? 1 : 0) - (left ? 1 : 0);
  }
}
