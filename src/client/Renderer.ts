/**
 * @fileoverview Canvas 像素风格渲染器，负责绘制游戏画面和触控 UI 覆盖层。
 */

import { GameState, PlayerState, PlayerAction, Platform, Projectile, CharacterType } from '../shared/types';
import * as C from '../shared/constants';
import { TouchControlState } from './Input';

/** Canvas 2D 像素风渲染器，绘制玩家、平台、HUD 和触控 UI。 */
export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];

  /** @param canvas 目标画布元素。 */
  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
  }

  /**
   * 渲染一帧完整画面。
   * @param state 当前游戏状态。
   * @param localPlayerId 本地玩家 ID，用于高亮显示。
   * @param touchState 可选的触控状态，用于绘制虚拟摇杆。
   * @param buttons 可选的按钮布局数组。
   */
  render(state: GameState, localPlayerId: string, touchState?: TouchControlState, buttons?: any[]): void {
    this.ctx.fillStyle = '#16213e';
    this.ctx.fillRect(0, 0, C.CANVAS_WIDTH, C.CANVAS_HEIGHT);

    this.drawBackground(state);
    this.drawPlatforms(state.platforms);

    for (const player of state.players) {
      this.drawPlayer(player);
    }

    this.drawProjectiles(state.projectiles);

    this.updateParticles();
    this.drawHUD(state, localPlayerId);
    this.drawOverlay(state);

    if (touchState && buttons) {
      this.drawTouchControls(touchState, buttons);
    }
  }

  /**
   * 绘制触控 UI 覆盖层（摇杆和按钮）。
   * @param touch 当前触控状态。
   * @param buttons 按钮区域列表。
   */
  private drawTouchControls(touch: TouchControlState, buttons: any[]): void {
    this.ctx.save();

    if (touch.joystickActive) {
      this.ctx.beginPath();
      this.ctx.arc(touch.joystickBaseX, touch.joystickBaseY, 60, 0, Math.PI * 2);
      this.ctx.fillStyle = 'rgba(255,255,255,0.1)';
      this.ctx.fill();
      this.ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      this.ctx.lineWidth = 2;
      this.ctx.stroke();

      this.ctx.beginPath();
      this.ctx.arc(touch.joystickX, touch.joystickY, 25, 0, Math.PI * 2);
      this.ctx.fillStyle = 'rgba(255,255,255,0.4)';
      this.ctx.fill();
    } else {
      this.ctx.beginPath();
      this.ctx.arc(160, C.CANVAS_HEIGHT - 140, 55, 0, Math.PI * 2);
      this.ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      this.ctx.lineWidth = 2;
      this.ctx.stroke();
      this.ctx.fillStyle = 'rgba(255,255,255,0.06)';
      this.ctx.fill();
    }

    for (const btn of buttons) {
      const pressed = touch.buttons[btn.id as keyof typeof touch.buttons];
      this.ctx.beginPath();
      this.ctx.arc(btn.x, btn.y, btn.radius, 0, Math.PI * 2);
      this.ctx.fillStyle = pressed
        ? btn.color + 'aa'
        : btn.color + '33';
      this.ctx.fill();
      this.ctx.strokeStyle = btn.color + (pressed ? 'ff' : '88');
      this.ctx.lineWidth = pressed ? 3 : 2;
      this.ctx.stroke();

      this.ctx.fillStyle = pressed ? '#fff' : 'rgba(255,255,255,0.8)';
      this.ctx.font = 'bold 18px sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(btn.label, btn.x, btn.y);
    }

    this.ctx.restore();
  }

  /** 绘制星空背景粒子。 */
  private drawBackground(state: GameState): void {
    this.ctx.fillStyle = '#0f3460';
    for (let i = 0; i < 50; i++) {
      const x = (i * 73 + state.tick * 0.1) % C.CANVAS_WIDTH;
      const y = (i * 37) % C.CANVAS_HEIGHT;
      const size = (i % 3) + 1;
      this.ctx.fillRect(x, y, size, size);
    }
  }

  /**
   * 绘制地图平台。
   * @param platforms 平台列表。
   */
  private drawPlatforms(platforms: Platform[]): void {
    for (const plat of platforms) {
      this.ctx.fillStyle = '#4a6741';
      this.ctx.fillRect(plat.x, plat.y, plat.width, 4);

      this.ctx.fillStyle = '#3d3d3d';
      this.ctx.fillRect(plat.x, plat.y + 4, plat.width, plat.height - 4);

      this.ctx.fillStyle = '#555';
      this.ctx.fillRect(plat.x, plat.y, 2, plat.height);
      this.ctx.fillRect(plat.x + plat.width - 2, plat.y, 2, plat.height);
    }
  }

  /**
   * 绘制所有飞行物。
   * @param projectiles 飞行物列表。
   */
  private drawProjectiles(projectiles: Projectile[]): void {
    if (!projectiles) return;
    for (const proj of projectiles) {
      this.ctx.save();
      this.ctx.translate(proj.x, proj.y);

      const color = this.getProjectileColor(proj.characterType);
      this.ctx.fillStyle = color;
      this.ctx.shadowColor = color;
      this.ctx.shadowBlur = 6;

      this.ctx.beginPath();
      this.ctx.arc(0, 0, proj.size / 2, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.shadowBlur = 0;
      this.ctx.fillStyle = '#fff';
      this.ctx.beginPath();
      this.ctx.arc(-proj.size / 6, -proj.size / 6, proj.size / 5, 0, Math.PI * 2);
      this.ctx.fill();

      this.ctx.restore();
    }
  }

  /** 根据角色类型返回飞行物颜色。 */
  private getProjectileColor(type: CharacterType): string {
    switch (type) {
      case CharacterType.ASSASSIN: return '#cc44ff';
      case CharacterType.SWORDSMAN: return '#44aaff';
      case CharacterType.MAGE: return '#44ffcc';
      case CharacterType.ARCHER: return '#ffcc44';
      default: return '#ffffff';
    }
  }

  /**
   * 绘制单个玩家的像素火柴人。
   * @param player 玩家状态。
   */
  private drawPlayer(player: PlayerState): void {
    if (!player.alive && player.action === PlayerAction.DEAD) {
      this.drawDeadPlayer(player);
      return;
    }

    const { x, y, facing, color, action, actionFrame, invincible } = player;

    if (invincible > 0 && Math.floor(invincible / 3) % 2 === 0) return;

    this.ctx.save();
    this.ctx.translate(x, y);
    this.ctx.scale(facing, 1);

    const c = color;
    const dark = this.darkenColor(c, 0.6);

    this.ctx.fillStyle = c;
    this.ctx.fillRect(-6, -C.PLAYER_HEIGHT, 12, 12);
    this.ctx.fillStyle = dark;
    this.ctx.fillRect(-4, -C.PLAYER_HEIGHT + 2, 3, 3);
    this.ctx.fillRect(1, -C.PLAYER_HEIGHT + 2, 3, 3);

    this.ctx.fillStyle = c;
    this.ctx.fillRect(-5, -C.PLAYER_HEIGHT + 14, 10, 16);

    switch (action) {
      case PlayerAction.IDLE:
        this.drawIdlePose(c, dark);
        break;
      case PlayerAction.RUN:
        this.drawRunPose(c, dark, actionFrame);
        break;
      case PlayerAction.JUMP:
      case PlayerAction.FALL:
        this.drawJumpPose(c, dark);
        break;
      case PlayerAction.MELEE:
        this.drawMeleePose(c, dark, actionFrame);
        break;
      case PlayerAction.RANGED:
        this.drawRangedPose(c, dark, actionFrame);
        break;
      case PlayerAction.DODGE:
        this.drawDodgePose(c, dark);
        break;
      case PlayerAction.HURT:
        this.drawHurtPose(c, dark);
        break;
      default:
        this.drawIdlePose(c, dark);
    }

    this.ctx.restore();

    this.ctx.fillStyle = '#fff';
    this.ctx.font = '10px Courier New';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(player.name, x, y - C.PLAYER_HEIGHT - 8);
  }

  /** 绘制待机姿势。 */
  private drawIdlePose(c: string, dark: string): void {
    this.ctx.fillStyle = dark;
    this.ctx.fillRect(-8, -30, 4, 14);
    this.ctx.fillRect(4, -30, 4, 14);
    this.ctx.fillRect(-5, -18, 4, 16);
    this.ctx.fillRect(1, -18, 4, 16);
  }

  /** 绘制奔跑姿势。 */
  private drawRunPose(c: string, dark: string, frame: number): void {
    const swing = Math.sin(Date.now() * 0.01) * 4;
    this.ctx.fillStyle = dark;
    this.ctx.fillRect(-8, -30 + swing, 4, 14);
    this.ctx.fillRect(4, -30 - swing, 4, 14);
    this.ctx.fillRect(-5, -18, 4, 14 + swing);
    this.ctx.fillRect(1, -18, 4, 14 - swing);
  }

  /** 绘制跳跃/下落姿势。 */
  private drawJumpPose(c: string, dark: string): void {
    this.ctx.fillStyle = dark;
    this.ctx.fillRect(-10, -38, 4, 12);
    this.ctx.fillRect(6, -38, 4, 12);
    this.ctx.fillRect(-5, -18, 4, 10);
    this.ctx.fillRect(1, -18, 4, 10);
  }

  /** 绘制近战攻击姿势及打击特效。 */
  private drawMeleePose(c: string, dark: string, frame: number): void {
    this.ctx.fillStyle = dark;
    this.ctx.fillRect(5, -28, 20, 4);
    this.ctx.fillRect(-12, -28, 4, 10);
    this.ctx.fillRect(-6, -18, 4, 16);
    this.ctx.fillRect(2, -18, 4, 16);

    if (frame > 5 && frame < 12) {
      this.ctx.fillStyle = '#ffff44';
      this.ctx.fillRect(25, -30, 8, 8);
      this.ctx.fillRect(28, -33, 4, 4);
      this.ctx.fillRect(30, -27, 4, 4);
    }
  }

  /** 绘制远程攻击姿势及发射特效。 */
  private drawRangedPose(c: string, dark: string, frame: number): void {
    this.ctx.fillStyle = dark;
    this.ctx.fillRect(-8, -32, 4, 10);
    this.ctx.fillRect(5, -30, 18, 4);
    this.ctx.fillRect(-5, -18, 4, 16);
    this.ctx.fillRect(1, -18, 4, 16);

    if (frame > 3 && frame < 10) {
      this.ctx.fillStyle = '#44ccff';
      this.ctx.fillRect(24, -32, 6, 6);
      this.ctx.fillRect(28, -30, 4, 4);
    }
  }

  /** 绘制闪避姿势。 */
  private drawDodgePose(c: string, dark: string): void {
    this.ctx.globalAlpha = 0.6;
    this.ctx.fillStyle = dark;
    this.ctx.fillRect(-6, -34, 12, 8);
    this.ctx.fillRect(-8, -26, 16, 12);
    this.ctx.fillRect(-5, -14, 4, 10);
    this.ctx.fillRect(1, -14, 4, 10);
    this.ctx.globalAlpha = 1.0;
  }

  /** 绘制受伤姿势。 */
  private drawHurtPose(c: string, dark: string): void {
    this.ctx.fillStyle = dark;
    this.ctx.fillRect(-10, -32, 4, 8);
    this.ctx.fillRect(2, -34, 4, 8);
    this.ctx.fillRect(-6, -18, 4, 12);
    this.ctx.fillRect(0, -16, 4, 14);
    this.ctx.fillStyle = '#ffff00';
    this.ctx.fillRect(8, -44, 4, 4);
    this.ctx.fillRect(-10, -46, 3, 3);
  }

  /** 绘制死亡玩家（倒地状态）。 */
  private drawDeadPlayer(player: PlayerState): void {
    this.ctx.save();
    this.ctx.globalAlpha = 0.4;
    this.ctx.translate(player.x, player.y);
    this.ctx.fillStyle = player.color;
    this.ctx.fillRect(-16, -6, 32, 6);
    this.ctx.fillStyle = '#000';
    this.ctx.fillRect(-14, -5, 2, 2);
    this.ctx.fillRect(-10, -5, 2, 2);
    this.ctx.restore();
  }

  /**
   * 绘制顶部 HUD（血条、名称、分数和回合信息）。
   * @param state 游戏状态。
   * @param localPlayerId 本地玩家 ID。
   */
  private drawHUD(state: GameState, localPlayerId: string): void {
    const barWidth = 120;
    const barHeight = 14;
    const startX = 30;
    const startY = 20;

    for (let i = 0; i < state.players.length; i++) {
      const p = state.players[i];
      const x = startX + i * (barWidth + 40);
      const y = startY;

      this.ctx.fillStyle = '#333';
      this.ctx.fillRect(x, y, barWidth, barHeight);

      const hpRatio = p.hp / p.maxHp;
      this.ctx.fillStyle = hpRatio > 0.5 ? p.color : hpRatio > 0.25 ? '#ffaa00' : '#ff0000';
      this.ctx.fillRect(x, y, barWidth * hpRatio, barHeight);

      this.ctx.strokeStyle = '#fff';
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(x, y, barWidth, barHeight);

      this.ctx.fillStyle = p.id === localPlayerId ? '#ffff00' : '#fff';
      this.ctx.font = '11px Courier New';
      this.ctx.textAlign = 'left';
      this.ctx.fillText(`${p.name} [${p.score}]`, x, y + barHeight + 14);
    }

    this.ctx.fillStyle = '#aaa';
    this.ctx.font = '14px Courier New';
    this.ctx.textAlign = 'right';
    this.ctx.fillText(`Round ${state.round}/${state.maxRounds} | ${state.mapName}`, C.CANVAS_WIDTH - 20, 30);
  }

  /** 绘制回合/游戏状态覆盖层（倒计时、胜利提示等）。 */
  private drawOverlay(state: GameState): void {
    if (state.roundState === 'countdown') {
      this.ctx.fillStyle = 'rgba(0,0,0,0.5)';
      this.ctx.fillRect(0, 0, C.CANVAS_WIDTH, C.CANVAS_HEIGHT);
      this.ctx.fillStyle = '#fff';
      this.ctx.font = '72px Courier New';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(
        state.countdown > 0 ? state.countdown.toString() : 'FIGHT!',
        C.CANVAS_WIDTH / 2, C.CANVAS_HEIGHT / 2
      );
    }

    if (state.roundState === 'roundEnd') {
      this.ctx.fillStyle = 'rgba(0,0,0,0.4)';
      this.ctx.fillRect(0, 0, C.CANVAS_WIDTH, C.CANVAS_HEIGHT);
      const alive = state.players.find(p => p.alive);
      this.ctx.fillStyle = '#ffaa00';
      this.ctx.font = '36px Courier New';
      this.ctx.textAlign = 'center';
      this.ctx.fillText(
        alive ? `${alive.name} wins the round!` : 'Draw!',
        C.CANVAS_WIDTH / 2, C.CANVAS_HEIGHT / 2
      );
    }

    if (state.roundState === 'gameEnd') {
      this.ctx.fillStyle = 'rgba(0,0,0,0.7)';
      this.ctx.fillRect(0, 0, C.CANVAS_WIDTH, C.CANVAS_HEIGHT);
      this.ctx.fillStyle = '#ff4444';
      this.ctx.font = '48px Courier New';
      this.ctx.textAlign = 'center';
      this.ctx.fillText('GAME OVER', C.CANVAS_WIDTH / 2, C.CANVAS_HEIGHT / 2 - 40);
      this.ctx.fillStyle = '#ffaa00';
      this.ctx.font = '32px Courier New';
      this.ctx.fillText(
        state.winner ? `${state.winner} wins!` : 'Draw!',
        C.CANVAS_WIDTH / 2, C.CANVAS_HEIGHT / 2 + 20
      );
      this.ctx.fillStyle = '#888';
      this.ctx.font = '16px Courier New';
      this.ctx.fillText('Refresh to play again', C.CANVAS_WIDTH / 2, C.CANVAS_HEIGHT / 2 + 60);
    }
  }

  /** 更新并绘制粒子效果。 */
  private updateParticles(): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      this.ctx.fillStyle = p.color;
      this.ctx.globalAlpha = p.life / p.maxLife;
      this.ctx.fillRect(p.x, p.y, p.size, p.size);
      this.ctx.globalAlpha = 1;
    }
  }

  /**
   * 在指定位置生成命中粒子特效。
   * @param x 粒子生成 X 坐标。
   * @param y 粒子生成 Y 坐标。
   * @param color 粒子颜色。
   */
  addHitParticles(x: number, y: number, color: string): void {
    for (let i = 0; i < 8; i++) {
      this.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
        life: 15 + Math.random() * 10,
        maxLife: 25,
        size: 3 + Math.random() * 3,
        color,
      });
    }
  }

  /**
   * 将十六进制颜色按比例变暗。
   * @param hex 十六进制颜色值（如 #FF4444）。
   * @param factor 暗化因子（0-1）。
   * @returns RGB 颜色字符串。
   */
  private darkenColor(hex: string, factor: number): string {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgb(${Math.floor(r * factor)},${Math.floor(g * factor)},${Math.floor(b * factor)})`;
  }
}

/** 粒子效果数据结构。 */
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}
