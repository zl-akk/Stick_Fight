/**
 * @fileoverview 服务端玩家实体，封装玩家状态和输入缓冲。
 */

import { PlayerState, PlayerAction, InputState, CharacterType } from '../shared/types';
import * as C from '../shared/constants';

/** 服务端玩家实体，管理单个玩家的状态和输入。 */
export class Player {
  id: string;
  name: string;
  characterType: CharacterType;
  state: PlayerState;
  input: InputState;
  isBot: boolean;

  /**
   * @param id 玩家唯一标识符。
   * @param name 玩家显示名称。
   * @param colorIndex 颜色索引，用于从 PLAYER_COLORS 中分配颜色。
   * @param characterType 玩家选择的角色职业。
   * @param isBot 是否为机器人玩家。
   */
  constructor(id: string, name: string, colorIndex: number, characterType: CharacterType = CharacterType.SWORDSMAN, isBot: boolean = false) {
    this.id = id;
    this.name = name;
    this.characterType = characterType;
    this.isBot = isBot;
    this.input = { left: false, right: false, jump: false, melee: false, ranged: false, dodge: false };
    this.state = {
      id,
      name,
      characterType,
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
      attackCooldown: 0,
      rangedCooldown: 0,
      comboStep: 0,
      comboTimer: 0,
      invincible: 0,
      dodgeCooldown: 0,
      score: 0,
      color: C.PLAYER_COLORS[colorIndex % C.PLAYER_COLORS.length],
      alive: true,
    };
  }

  /**
   * 重置玩家到指定出生点，恢复满血和初始状态。
   * @param spawnX 出生点 X 坐标。
   * @param spawnY 出生点 Y 坐标。
   */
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
    this.state.attackCooldown = 0;
    this.state.invincible = C.INVINCIBLE_FRAMES;
    this.state.dodgeCooldown = 0;
    this.input = { left: false, right: false, jump: false, melee: false, ranged: false, dodge: false };
  }

  /**
   * 设置角色职业。
   * @param characterType 新的角色职业。
   */
  setCharacter(characterType: CharacterType): void {
    this.characterType = characterType;
    this.state.characterType = characterType;
  }
}
