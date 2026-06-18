import { PlayerState, PlayerAction, InputState } from '../shared/types';
import * as C from '../shared/constants';

export class Player {
  id: string;
  name: string;
  state: PlayerState;
  input: InputState;

  constructor(id: string, name: string, colorIndex: number) {
    this.id = id;
    this.name = name;
    this.input = { left: false, right: false, jump: false, punch: false, kick: false, slam: false, dash: false };
    this.state = {
      id,
      name,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      hp: C.MAX_HP,
      maxHp: C.MAX_HP,
      facing: 1,
      action: PlayerAction.IDLE,
      actionFrame: 0,
      jumpsLeft: 2,
      dashCooldown: 0,
      attackCooldown: 0,
      invincible: 0,
      score: 0,
      color: C.PLAYER_COLORS[colorIndex % C.PLAYER_COLORS.length],
      alive: true,
    };
  }

  reset(spawnX: number, spawnY: number): void {
    this.state.x = spawnX;
    this.state.y = spawnY;
    this.state.vx = 0;
    this.state.vy = 0;
    this.state.hp = C.MAX_HP;
    this.state.alive = true;
    this.state.action = PlayerAction.IDLE;
    this.state.actionFrame = 0;
    this.state.jumpsLeft = 2;
    this.state.dashCooldown = 0;
    this.state.attackCooldown = 0;
    this.state.invincible = C.INVINCIBLE_FRAMES;
    this.input = { left: false, right: false, jump: false, punch: false, kick: false, slam: false, dash: false };
  }
}
