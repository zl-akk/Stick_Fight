import { GameState, PlayerState, PlayerAction, Platform } from '../shared/types';
import * as C from '../shared/constants';
import { TouchControlState } from './Input';

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
  }

  render(state: GameState, localPlayerId: string, touchState?: TouchControlState, buttons?: any[]): void {
    this.ctx.fillStyle = '#16213e';
    this.ctx.fillRect(0, 0, C.CANVAS_WIDTH, C.CANVAS_HEIGHT);

    this.drawBackground(state);
    this.drawPlatforms(state.platforms);

    for (const player of state.players) {
      this.drawPlayer(player);
    }

    this.updateParticles();
    this.drawHUD(state, localPlayerId);
    this.drawOverlay(state);

    if (touchState && buttons) {
      this.drawTouchControls(touchState, buttons);
    }
  }

  private drawTouchControls(touch: TouchControlState, buttons: any[]): void {
    this.ctx.save();

    // Joystick
    if (touch.joystickActive) {
      // Base circle
      this.ctx.beginPath();
      this.ctx.arc(touch.joystickBaseX, touch.joystickBaseY, 60, 0, Math.PI * 2);
      this.ctx.fillStyle = 'rgba(255,255,255,0.1)';
      this.ctx.fill();
      this.ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      this.ctx.lineWidth = 2;
      this.ctx.stroke();

      // Thumb
      this.ctx.beginPath();
      this.ctx.arc(touch.joystickX, touch.joystickY, 25, 0, Math.PI * 2);
      this.ctx.fillStyle = 'rgba(255,255,255,0.4)';
      this.ctx.fill();
    } else {
      // Hint circle when not active
      this.ctx.beginPath();
      this.ctx.arc(150, C.CANVAS_HEIGHT - 130, 55, 0, Math.PI * 2);
      this.ctx.strokeStyle = 'rgba(255,255,255,0.15)';
      this.ctx.lineWidth = 2;
      this.ctx.stroke();
      this.ctx.fillStyle = 'rgba(255,255,255,0.06)';
      this.ctx.fill();
    }

    // Buttons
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

      // Label
      this.ctx.fillStyle = pressed ? '#fff' : 'rgba(255,255,255,0.7)';
      this.ctx.font = 'bold 16px sans-serif';
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(btn.label, btn.x, btn.y);
    }

    this.ctx.restore();
  }

  private drawBackground(state: GameState): void {
    this.ctx.fillStyle = '#0f3460';
    for (let i = 0; i < 50; i++) {
      const x = (i * 73 + state.tick * 0.1) % C.CANVAS_WIDTH;
      const y = (i * 37) % C.CANVAS_HEIGHT;
      const size = (i % 3) + 1;
      this.ctx.fillRect(x, y, size, size);
    }
  }

  private drawPlatforms(platforms: Platform[]): void {
    for (const plat of platforms) {
      // Platform top surface
      this.ctx.fillStyle = '#4a6741';
      this.ctx.fillRect(plat.x, plat.y, plat.width, 4);

      // Platform body
      this.ctx.fillStyle = '#3d3d3d';
      this.ctx.fillRect(plat.x, plat.y + 4, plat.width, plat.height - 4);

      // Edge highlights
      this.ctx.fillStyle = '#555';
      this.ctx.fillRect(plat.x, plat.y, 2, plat.height);
      this.ctx.fillRect(plat.x + plat.width - 2, plat.y, 2, plat.height);
    }
  }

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

    // Body (pixel art style stick figure)
    const c = color;
    const dark = this.darkenColor(c, 0.6);

    // Head
    this.ctx.fillStyle = c;
    this.ctx.fillRect(-6, -C.PLAYER_HEIGHT, 12, 12);
    this.ctx.fillStyle = dark;
    this.ctx.fillRect(-4, -C.PLAYER_HEIGHT + 2, 3, 3); // eye
    this.ctx.fillRect(1, -C.PLAYER_HEIGHT + 2, 3, 3); // eye

    // Torso
    this.ctx.fillStyle = c;
    this.ctx.fillRect(-5, -C.PLAYER_HEIGHT + 14, 10, 16);

    // Arms and legs based on action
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
      case PlayerAction.PUNCH:
        this.drawPunchPose(c, dark, actionFrame);
        break;
      case PlayerAction.KICK:
        this.drawKickPose(c, dark, actionFrame);
        break;
      case PlayerAction.SLAM:
        this.drawSlamPose(c, dark);
        break;
      case PlayerAction.DASH:
        this.drawDashPose(c, dark);
        break;
      case PlayerAction.HURT:
        this.drawHurtPose(c, dark);
        break;
      default:
        this.drawIdlePose(c, dark);
    }

    this.ctx.restore();

    // Name above head
    this.ctx.fillStyle = '#fff';
    this.ctx.font = '10px Courier New';
    this.ctx.textAlign = 'center';
    this.ctx.fillText(player.name, x, y - C.PLAYER_HEIGHT - 8);
  }

  private drawIdlePose(c: string, dark: string): void {
    // Arms down
    this.ctx.fillStyle = dark;
    this.ctx.fillRect(-8, -30, 4, 14);
    this.ctx.fillRect(4, -30, 4, 14);
    // Legs
    this.ctx.fillRect(-5, -18, 4, 16);
    this.ctx.fillRect(1, -18, 4, 16);
  }

  private drawRunPose(c: string, dark: string, frame: number): void {
    const swing = Math.sin(Date.now() * 0.01) * 4;
    this.ctx.fillStyle = dark;
    // Arms swinging
    this.ctx.fillRect(-8, -30 + swing, 4, 14);
    this.ctx.fillRect(4, -30 - swing, 4, 14);
    // Legs
    this.ctx.fillRect(-5, -18, 4, 14 + swing);
    this.ctx.fillRect(1, -18, 4, 14 - swing);
  }

  private drawJumpPose(c: string, dark: string): void {
    this.ctx.fillStyle = dark;
    // Arms up
    this.ctx.fillRect(-10, -38, 4, 12);
    this.ctx.fillRect(6, -38, 4, 12);
    // Legs tucked
    this.ctx.fillRect(-5, -18, 4, 10);
    this.ctx.fillRect(1, -18, 4, 10);
  }

  private drawPunchPose(c: string, dark: string, frame: number): void {
    this.ctx.fillStyle = dark;
    // Punching arm extended
    this.ctx.fillRect(5, -28, 20, 4);
    // Other arm back
    this.ctx.fillRect(-12, -28, 4, 10);
    // Legs stance
    this.ctx.fillRect(-6, -18, 4, 16);
    this.ctx.fillRect(2, -18, 4, 16);

    // Punch effect
    if (frame > 5 && frame < 12) {
      this.ctx.fillStyle = '#ffff44';
      this.ctx.fillRect(25, -30, 8, 8);
      this.ctx.fillRect(28, -33, 4, 4);
      this.ctx.fillRect(30, -27, 4, 4);
    }
  }

  private drawKickPose(c: string, dark: string, frame: number): void {
    this.ctx.fillStyle = dark;
    // Arms defensive
    this.ctx.fillRect(-8, -32, 4, 10);
    this.ctx.fillRect(4, -32, 4, 10);
    // Kicking leg extended
    this.ctx.fillRect(5, -12, 22, 4);
    // Standing leg
    this.ctx.fillRect(-5, -18, 4, 16);

    if (frame > 5 && frame < 15) {
      this.ctx.fillStyle = '#ffaa44';
      this.ctx.fillRect(27, -15, 6, 6);
    }
  }

  private drawSlamPose(c: string, dark: string): void {
    this.ctx.fillStyle = dark;
    // Arms up
    this.ctx.fillRect(-10, -40, 4, 8);
    this.ctx.fillRect(6, -40, 4, 8);
    // Legs down
    this.ctx.fillRect(-5, -18, 4, 18);
    this.ctx.fillRect(1, -18, 4, 18);
    // Slam effect below
    this.ctx.fillStyle = '#ff4444';
    this.ctx.fillRect(-8, 0, 16, 4);
    this.ctx.fillRect(-4, 4, 8, 4);
  }

  private drawDashPose(c: string, dark: string): void {
    this.ctx.fillStyle = dark;
    // Leaning forward
    this.ctx.fillRect(-12, -28, 4, 10);
    this.ctx.fillRect(-8, -24, 4, 10);
    // Legs trailing
    this.ctx.fillRect(-8, -18, 4, 14);
    this.ctx.fillRect(-4, -16, 4, 14);
    // Speed lines
    this.ctx.fillStyle = '#ffffff44';
    this.ctx.fillRect(-30, -35, 15, 2);
    this.ctx.fillRect(-25, -25, 12, 2);
    this.ctx.fillRect(-28, -15, 14, 2);
  }

  private drawHurtPose(c: string, dark: string): void {
    this.ctx.fillStyle = dark;
    // Recoiling
    this.ctx.fillRect(-10, -32, 4, 8);
    this.ctx.fillRect(2, -34, 4, 8);
    this.ctx.fillRect(-6, -18, 4, 12);
    this.ctx.fillRect(0, -16, 4, 14);
    // Pain stars
    this.ctx.fillStyle = '#ffff00';
    this.ctx.fillRect(8, -44, 4, 4);
    this.ctx.fillRect(-10, -46, 3, 3);
  }

  private drawDeadPlayer(player: PlayerState): void {
    this.ctx.save();
    this.ctx.globalAlpha = 0.4;
    this.ctx.translate(player.x, player.y);
    // Fallen stick figure
    this.ctx.fillStyle = player.color;
    this.ctx.fillRect(-16, -6, 32, 6);
    // X eyes
    this.ctx.fillStyle = '#000';
    this.ctx.fillRect(-14, -5, 2, 2);
    this.ctx.fillRect(-10, -5, 2, 2);
    this.ctx.restore();
  }

  private drawHUD(state: GameState, localPlayerId: string): void {
    const barWidth = 120;
    const barHeight = 14;
    const startX = 30;
    const startY = 20;

    for (let i = 0; i < state.players.length; i++) {
      const p = state.players[i];
      const x = startX + i * (barWidth + 40);
      const y = startY;

      // HP background
      this.ctx.fillStyle = '#333';
      this.ctx.fillRect(x, y, barWidth, barHeight);

      // HP fill
      const hpRatio = p.hp / p.maxHp;
      this.ctx.fillStyle = hpRatio > 0.5 ? p.color : hpRatio > 0.25 ? '#ffaa00' : '#ff0000';
      this.ctx.fillRect(x, y, barWidth * hpRatio, barHeight);

      // Border
      this.ctx.strokeStyle = '#fff';
      this.ctx.lineWidth = 1;
      this.ctx.strokeRect(x, y, barWidth, barHeight);

      // Name & score
      this.ctx.fillStyle = p.id === localPlayerId ? '#ffff00' : '#fff';
      this.ctx.font = '11px Courier New';
      this.ctx.textAlign = 'left';
      this.ctx.fillText(`${p.name} [${p.score}]`, x, y + barHeight + 14);
    }

    // Round info
    this.ctx.fillStyle = '#aaa';
    this.ctx.font = '14px Courier New';
    this.ctx.textAlign = 'right';
    this.ctx.fillText(`Round ${state.round}/${state.maxRounds} | ${state.mapName}`, C.CANVAS_WIDTH - 20, 30);
  }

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

  private darkenColor(hex: string, factor: number): string {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgb(${Math.floor(r * factor)},${Math.floor(g * factor)},${Math.floor(b * factor)})`;
  }
}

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
