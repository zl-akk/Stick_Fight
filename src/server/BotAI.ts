/**
 * @fileoverview 机器人 AI 模块，为 bot 玩家生成每帧输入决策。
 */

import { Player } from './Player';
import { InputState, PlayerState, Platform } from '../shared/types';
import { CHARACTERS } from '../shared/characters';
import * as C from '../shared/constants';

/**
 * 为机器人玩家生成当前帧的输入。
 * @param bot 机器人玩家。
 * @param allPlayers 所有存活玩家状态列表。
 * @param platforms 当前地图平台列表。
 */
export function generateBotInput(bot: Player, allPlayers: PlayerState[], platforms: Platform[]): void {
  if (!bot.state.alive) return;

  const input: InputState = { left: false, right: false, jump: false, melee: false, ranged: false, dodge: false };
  const self = bot.state;

  const target = findNearestTarget(self, allPlayers);
  if (!target) {
    bot.input = input;
    return;
  }

  const dx = target.x - self.x;
  const dy = target.y - self.y;
  const dist = Math.abs(dx);

  const charDef = CHARACTERS[bot.characterType];
  const meleeRange = charDef.meleeCombo[0].range;

  if (dx > 20) {
    input.right = true;
  } else if (dx < -20) {
    input.left = true;
  }

  if (dy < -60 && self.jumpsLeft > 0 && Math.random() < 0.05) {
    input.jump = true;
  }

  if (!isOnPlatform(self, platforms) && self.vy > 2 && self.jumpsLeft > 0 && Math.random() < 0.1) {
    input.jump = true;
  }

  if (dist < meleeRange && Math.abs(dy) < C.PLAYER_HEIGHT) {
    if (self.attackCooldown <= 0 && Math.random() < 0.15) {
      input.melee = true;
    }
  } else if (dist < 300 && dist > meleeRange) {
    if (self.attackCooldown <= 0 && Math.random() < 0.05) {
      input.ranged = true;
    }
  }

  if (self.hp < 30 && dist < 80 && self.dodgeCooldown <= 0 && Math.random() < 0.08) {
    input.dodge = true;
  }

  bot.input.left = input.left;
  bot.input.right = input.right;
  bot.input.jump = bot.input.jump || input.jump;
  bot.input.melee = bot.input.melee || input.melee;
  bot.input.ranged = bot.input.ranged || input.ranged;
  bot.input.dodge = bot.input.dodge || input.dodge;
}

function findNearestTarget(self: PlayerState, allPlayers: PlayerState[]): PlayerState | null {
  let nearest: PlayerState | null = null;
  let minDist = Infinity;

  for (const p of allPlayers) {
    if (p.id === self.id || !p.alive) continue;
    const d = Math.abs(p.x - self.x) + Math.abs(p.y - self.y);
    if (d < minDist) {
      minDist = d;
      nearest = p;
    }
  }
  return nearest;
}

function isOnPlatform(player: PlayerState, platforms: Platform[]): boolean {
  for (const plat of platforms) {
    const playerLeft = player.x - C.PLAYER_WIDTH / 2;
    const playerRight = player.x + C.PLAYER_WIDTH / 2;
    if (playerRight > plat.x && playerLeft < plat.x + plat.width &&
      Math.abs(player.y - plat.y) < 2) {
      return true;
    }
  }
  return false;
}
