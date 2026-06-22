/**
 * @fileoverview 触屏输入与键盘输入管理模块，实现虚拟摇杆和按钮控制。
 */

import { InputState } from '../shared/types';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../shared/constants';

/** 触控 UI 的可视状态，供渲染器绘制覆盖层。 */
export interface TouchControlState {
  joystickActive: boolean;
  joystickBaseX: number;
  joystickBaseY: number;
  joystickX: number;
  joystickY: number;
  buttons: { melee: boolean; ranged: boolean; dodge: boolean; jump: boolean };
}

/** 按钮触控区域定义。 */
interface ButtonZone {
  id: keyof TouchControlState['buttons'];
  x: number;
  y: number;
  radius: number;
  label: string;
  color: string;
}

/**
 * 输入管理器，统一处理触屏虚拟摇杆/按钮和键盘输入，
 * 支持输入缓冲以减少高延迟下的输入丢失。
 */
export class Input {
  private keys: Set<string> = new Set();
  private justPressed: Set<string> = new Set();
  private inputBuffer: Map<string, number> = new Map();
  private readonly BUFFER_FRAMES = 6;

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
    buttons: { melee: false, ranged: false, dodge: false, jump: false },
  };

  /** @param canvas 游戏画布元素，用于绑定触摸事件和坐标换算。 */
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.setupKeyboard();
    this.setupTouch();
    this.updateButtonLayout();
    window.addEventListener('resize', () => this.updateButtonLayout());
  }

  /** 根据画布逻辑尺寸计算按钮位置。 */
  private updateButtonLayout(): void {
    const r = 42;
    const rightCenterX = CANVAS_WIDTH - 160;
    const rightCenterY = CANVAS_HEIGHT - 180;

    const jumpX = 160;
    const jumpY = CANVAS_HEIGHT - 280;

    this.buttons = [
      { id: 'dodge', x: rightCenterX, y: rightCenterY - 60, radius: r, label: '闪', color: '#aa44ff' },
      { id: 'ranged', x: rightCenterX - 60, y: rightCenterY + 40, radius: r, label: '远', color: '#ff4444' },
      { id: 'melee', x: rightCenterX + 60, y: rightCenterY + 40, radius: r, label: '近', color: '#ffaa00' },
      { id: 'jump', x: jumpX, y: jumpY, radius: r + 4, label: '跳', color: '#44ff44' },
    ];
  }

  /**
   * 获取当前按钮布局，供渲染器绘制。
   * @returns 按钮区域数组。
   */
  getButtons(): ButtonZone[] {
    return this.buttons;
  }

  /** 绑定键盘事件，仅拦截游戏相关按键。 */
  private setupKeyboard(): void {
    const gameKeys = new Set([
      'KeyA', 'KeyD', 'KeyW',
      'Digit1', 'Digit2', 'Digit3',
      'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
      'Space',
    ]);

    window.addEventListener('keydown', (e) => {
      if (!gameKeys.has(e.code)) return;
      if (!this.keys.has(e.code)) {
        this.justPressed.add(e.code);
        this.inputBuffer.set(e.code, this.BUFFER_FRAMES);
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

  /** 绑定触摸事件到游戏画布。 */
  private setupTouch(): void {
    this.canvas.addEventListener('touchstart', (e) => this.onTouchStart(e), { passive: false });
    this.canvas.addEventListener('touchmove', (e) => this.onTouchMove(e), { passive: false });
    this.canvas.addEventListener('touchend', (e) => this.onTouchEnd(e), { passive: false });
    this.canvas.addEventListener('touchcancel', (e) => this.onTouchEnd(e), { passive: false });
  }

  /**
   * 将屏幕坐标转换为画布逻辑坐标。
   * @param clientX 屏幕 X 坐标。
   * @param clientY 屏幕 Y 坐标。
   * @returns 逻辑坐标。
   */
  private canvasToLogical(clientX: number, clientY: number): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  /** 处理触摸开始事件，判定摇杆激活或按钮按下。 */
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
        this.inputBuffer.set('btn_' + btn.id, this.BUFFER_FRAMES);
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

  /** 处理触摸移动事件，更新摇杆偏移量。 */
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

  /** 处理触摸结束事件，释放摇杆或按钮。 */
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

  /**
   * 检测坐标是否命中某个按钮区域。
   * @param x 逻辑 X 坐标。
   * @param y 逻辑 Y 坐标。
   * @returns 命中的按钮或 null。
   */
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

  /**
   * 采集当前帧的输入状态，合并触屏与键盘输入。
   * @returns 当前帧的完整输入状态。
   */
  getState(): InputState {
    const threshold = 20;
    const jumpThreshold = -30;

    let left = this.joystickActive && this.joystickDX < -threshold;
    let right = this.joystickActive && this.joystickDX > threshold;
    let jump = this.consumeBuffer('btn_jump') || (this.joystickActive && this.joystickDY < jumpThreshold && !this.touchState.joystickActive);
    let melee = this.consumeBuffer('btn_melee');
    let ranged = this.consumeBuffer('btn_ranged');
    let dodge = this.consumeBuffer('btn_dodge');

    // Keyboard fallback
    left = left || this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    right = right || this.keys.has('KeyD') || this.keys.has('ArrowRight');
    jump = jump || this.consumeBuffer('KeyW') || this.consumeBuffer('ArrowUp') || this.consumeBuffer('Space');
    melee = melee || this.consumeBuffer('Digit2');
    ranged = ranged || this.consumeBuffer('Digit1');
    dodge = dodge || this.consumeBuffer('Digit3');

    this.touchState = {
      joystickActive: this.joystickActive,
      joystickBaseX: this.joystickBaseX,
      joystickBaseY: this.joystickBaseY,
      joystickX: this.joystickBaseX + this.joystickDX,
      joystickY: this.joystickBaseY + this.joystickDY,
      buttons: {
        melee: this.buttonsPressed.has('melee'),
        ranged: this.buttonsPressed.has('ranged'),
        dodge: this.buttonsPressed.has('dodge'),
        jump: this.buttonsPressed.has('jump'),
      },
    };

    this.justPressed.clear();
    this.buttonsJustPressed.clear();

    return { left, right, jump, melee, ranged, dodge };
  }

  /**
   * 消费输入缓冲，返回该帧是否有有效输入。
   * @param code 按键或按钮的缓冲 key。
   * @returns 缓冲是否仍有效。
   */
  private consumeBuffer(code: string): boolean {
    const remaining = this.inputBuffer.get(code);
    if (remaining && remaining > 0) {
      this.inputBuffer.set(code, remaining - 1);
      return true;
    }
    return false;
  }
}
