import { InputState } from '../shared/types';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../shared/constants';

export interface TouchControlState {
  joystickActive: boolean;
  joystickBaseX: number;
  joystickBaseY: number;
  joystickX: number;
  joystickY: number;
  buttons: { punch: boolean; kick: boolean; slam: boolean; dash: boolean; jump: boolean };
}

interface ButtonZone {
  id: keyof TouchControlState['buttons'];
  x: number;
  y: number;
  radius: number;
  label: string;
  color: string;
}

export class Input {
  private keys: Set<string> = new Set();
  private justPressed: Set<string> = new Set();

  private joystickTouchId: number | null = null;
  private joystickBaseX: number = 0;
  private joystickBaseY: number = 0;
  private joystickDX: number = 0;
  private joystickDY: number = 0;
  private joystickActive: boolean = false;
  private joystickRadius: number = 60;

  private buttonTouches: Map<number, string> = new Map();
  private buttonsPressed: Set<string> = new Set();
  private buttonsJustPressed: Set<string> = new Set();

  private canvas: HTMLCanvasElement;
  private buttons: ButtonZone[] = [];

  touchState: TouchControlState = {
    joystickActive: false,
    joystickBaseX: 0,
    joystickBaseY: 0,
    joystickX: 0,
    joystickY: 0,
    buttons: { punch: false, kick: false, slam: false, dash: false, jump: false },
  };

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.setupKeyboard();
    this.setupTouch();
    this.updateButtonLayout();
    window.addEventListener('resize', () => this.updateButtonLayout());
  }

  private updateButtonLayout(): void {
    const r = 38;
    const rightX = CANVAS_WIDTH - 130;
    const bottomY = CANVAS_HEIGHT - 100;

    this.buttons = [
      { id: 'punch', x: rightX - 50, y: bottomY, radius: r, label: 'P', color: '#ff4444' },
      { id: 'kick', x: rightX + 50, y: bottomY, radius: r, label: 'K', color: '#ffaa00' },
      { id: 'slam', x: rightX, y: bottomY - 80, radius: r, label: 'S', color: '#aa44ff' },
      { id: 'dash', x: rightX, y: bottomY + 80, radius: r - 8, label: 'D', color: '#44ccff' },
      { id: 'jump', x: 180, y: CANVAS_HEIGHT - 220, radius: r, label: 'J', color: '#44ff44' },
    ];
  }

  getButtons(): ButtonZone[] {
    return this.buttons;
  }

  private setupKeyboard(): void {
    const gameKeys = new Set([
      'KeyA', 'KeyD', 'KeyW', 'KeyJ', 'KeyK', 'KeyL',
      'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
      'Space', 'ShiftLeft', 'ShiftRight',
    ]);

    window.addEventListener('keydown', (e) => {
      if (!gameKeys.has(e.code)) return;
      if (!this.keys.has(e.code)) {
        this.justPressed.add(e.code);
      }
      this.keys.add(e.code);
      e.preventDefault();
    });

    window.addEventListener('keyup', (e) => {
      if (!gameKeys.has(e.code)) return;
      this.keys.delete(e.code);
      e.preventDefault();
    });
  }

  private setupTouch(): void {
    this.canvas.addEventListener('touchstart', (e) => this.onTouchStart(e), { passive: false });
    this.canvas.addEventListener('touchmove', (e) => this.onTouchMove(e), { passive: false });
    this.canvas.addEventListener('touchend', (e) => this.onTouchEnd(e), { passive: false });
    this.canvas.addEventListener('touchcancel', (e) => this.onTouchEnd(e), { passive: false });
  }

  private canvasToLogical(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  private onTouchStart(e: TouchEvent): void {
    e.preventDefault();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      const pos = this.canvasToLogical(touch.clientX, touch.clientY);

      const btn = this.hitButton(pos.x, pos.y);
      if (btn) {
        this.buttonTouches.set(touch.identifier, btn.id);
        this.buttonsPressed.add(btn.id);
        this.buttonsJustPressed.add(btn.id);
        continue;
      }

      if (pos.x < CANVAS_WIDTH / 2 && this.joystickTouchId === null) {
        this.joystickTouchId = touch.identifier;
        this.joystickBaseX = pos.x;
        this.joystickBaseY = pos.y;
        this.joystickDX = 0;
        this.joystickDY = 0;
        this.joystickActive = true;
      }
    }
  }

  private onTouchMove(e: TouchEvent): void {
    e.preventDefault();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === this.joystickTouchId) {
        const pos = this.canvasToLogical(touch.clientX, touch.clientY);
        let dx = pos.x - this.joystickBaseX;
        let dy = pos.y - this.joystickBaseY;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > this.joystickRadius) {
          dx = (dx / dist) * this.joystickRadius;
          dy = (dy / dist) * this.joystickRadius;
        }
        this.joystickDX = dx;
        this.joystickDY = dy;
      }
    }
  }

  private onTouchEnd(e: TouchEvent): void {
    e.preventDefault();
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];

      if (touch.identifier === this.joystickTouchId) {
        this.joystickTouchId = null;
        this.joystickActive = false;
        this.joystickDX = 0;
        this.joystickDY = 0;
      }

      const btnId = this.buttonTouches.get(touch.identifier);
      if (btnId) {
        this.buttonsPressed.delete(btnId);
        this.buttonTouches.delete(touch.identifier);
      }
    }
  }

  private hitButton(x: number, y: number): ButtonZone | null {
    for (const btn of this.buttons) {
      const dx = x - btn.x;
      const dy = y - btn.y;
      if (dx * dx + dy * dy <= (btn.radius + 15) * (btn.radius + 15)) {
        return btn;
      }
    }
    return null;
  }

  getState(): InputState {
    // Touch input
    const threshold = 20;
    const jumpThreshold = -30;

    let left = this.joystickActive && this.joystickDX < -threshold;
    let right = this.joystickActive && this.joystickDX > threshold;
    let jump = this.buttonsJustPressed.has('jump') || (this.joystickActive && this.joystickDY < jumpThreshold && !this.touchState.joystickActive);
    let punch = this.buttonsJustPressed.has('punch');
    let kick = this.buttonsJustPressed.has('kick');
    let slam = this.buttonsJustPressed.has('slam');
    let dash = this.buttonsJustPressed.has('dash');

    // Keyboard fallback
    left = left || this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    right = right || this.keys.has('KeyD') || this.keys.has('ArrowRight');
    jump = jump || this.justPressed.has('KeyW') || this.justPressed.has('ArrowUp') || this.justPressed.has('Space');
    punch = punch || this.justPressed.has('KeyJ');
    kick = kick || this.justPressed.has('KeyK');
    slam = slam || this.justPressed.has('KeyL');
    dash = dash || this.justPressed.has('ShiftLeft') || this.justPressed.has('ShiftRight');

    // Update touch visual state
    this.touchState = {
      joystickActive: this.joystickActive,
      joystickBaseX: this.joystickBaseX,
      joystickBaseY: this.joystickBaseY,
      joystickX: this.joystickBaseX + this.joystickDX,
      joystickY: this.joystickBaseY + this.joystickDY,
      buttons: {
        punch: this.buttonsPressed.has('punch'),
        kick: this.buttonsPressed.has('kick'),
        slam: this.buttonsPressed.has('slam'),
        dash: this.buttonsPressed.has('dash'),
        jump: this.buttonsPressed.has('jump'),
      },
    };

    this.justPressed.clear();
    this.buttonsJustPressed.clear();

    return { left, right, jump, punch, kick, slam, dash };
  }
}
