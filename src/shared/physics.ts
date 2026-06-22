/**
 * @fileoverview 物理引擎模块，处理玩家移动、重力、碰撞检测、攻击判定和飞行物。
 */

import { PlayerState, Platform, InputState, PlayerAction, Projectile, CharacterType } from './types';
import { CHARACTERS } from './characters';
import * as C from './constants';

/**
 * 根据玩家输入更新玩家状态，包括移动、跳跃、攻击和闪避。
 * @param player 待更新的玩家状态。
 * @param input 当前帧的输入状态。
 * @param platforms 当前地图的平台列表。
 */
export function applyInput(player: PlayerState, input: InputState, platforms: Platform[]): void {
  if (!player.alive) return;

  if (player.attackCooldown > 0) player.attackCooldown--;
  if (player.rangedCooldown > 0) player.rangedCooldown--;
  if (player.invincible > 0) player.invincible--;
  if (player.dodgeCooldown > 0) player.dodgeCooldown--;
  if (player.comboTimer > 0) {
    player.comboTimer--;
    if (player.comboTimer <= 0) {
      player.comboStep = 0;
    }
  }

  if (player.action === PlayerAction.HURT) {
    player.actionFrame--;
    if (player.actionFrame <= 0) {
      player.action = PlayerAction.IDLE;
    }
    player.comboStep = 0;
    player.comboTimer = 0;
    applyGravity(player);
    moveAndCollide(player, platforms);
    return;
  }

  if (player.action === PlayerAction.DODGE) {
    player.actionFrame--;
    if (player.actionFrame <= 0) {
      player.action = PlayerAction.IDLE;
      player.vx = 0;
    }
    moveAndCollide(player, platforms);
    return;
  }

  const isAttacking = player.action === PlayerAction.MELEE ||
    player.action === PlayerAction.RANGED;

  if (isAttacking) {
    player.actionFrame--;
    applyGravity(player);
    if (player.actionFrame <= 0) {
      player.action = PlayerAction.IDLE;
    }
    moveAndCollide(player, platforms);
    return;
  }

  // Dodge
  if (input.dodge && player.dodgeCooldown <= 0) {
    const charDef = CHARACTERS[player.characterType];
    player.action = PlayerAction.DODGE;
    player.actionFrame = C.DODGE_FRAMES;
    player.dodgeCooldown = C.DODGE_COOLDOWN;
    player.invincible = C.DODGE_INVINCIBLE_FRAMES;

    let dodgeDir = player.facing;
    if (input.left) dodgeDir = -1;
    else if (input.right) dodgeDir = 1;

    player.vx = dodgeDir * (charDef.dodgeDistance / C.DODGE_FRAMES);
    player.vy = 0;
    moveAndCollide(player, platforms);
    return;
  }

  // Movement
  if (input.left) {
    player.vx = -C.PLAYER_SPEED;
    player.facing = -1;
  } else if (input.right) {
    player.vx = C.PLAYER_SPEED;
    player.facing = 1;
  } else {
    player.vx *= 0.7;
    if (Math.abs(player.vx) < 0.5) player.vx = 0;
  }

  const onGround = isOnGround(player, platforms);

  // Jump
  if (input.jump && player.jumpsLeft > 0) {
    player.vy = player.jumpsLeft === 2 ? C.JUMP_FORCE : C.DOUBLE_JUMP_FORCE;
    player.jumpsLeft--;
    player.action = PlayerAction.JUMP;
  }

  // Attacks
  if (input.melee && player.attackCooldown <= 0) {
    const charDef = CHARACTERS[player.characterType];
    const step = player.comboStep;
    const combo = charDef.meleeCombo[step];
    player.action = PlayerAction.MELEE;
    player.actionFrame = combo.frames;
    player.attackCooldown = C.ATTACK_COOLDOWN;
    player.comboStep = (step + 1) % 4;
    player.comboTimer = C.COMBO_RESET_FRAMES + combo.frames;
  } else if (input.ranged && player.rangedCooldown <= 0) {
    const charDef = CHARACTERS[player.characterType];
    player.action = PlayerAction.RANGED;
    player.actionFrame = charDef.rangedAttack.frames;
    player.rangedCooldown = C.RANGED_COOLDOWN;
  }

  applyGravity(player);
  moveAndCollide(player, platforms);

  const nowAttacking = player.action === PlayerAction.MELEE ||
    player.action === PlayerAction.RANGED;

  if (onGround) {
    player.jumpsLeft = 2;
    if (!nowAttacking) {
      player.action = Math.abs(player.vx) > 1 ? PlayerAction.RUN : PlayerAction.IDLE;
    }
  } else if (!nowAttacking && player.action !== PlayerAction.JUMP) {
    player.action = PlayerAction.FALL;
  }
}

/**
 * 对玩家施加重力加速度，并限制最大下落速度。
 * @param player 待更新的玩家状态。
 */
function applyGravity(player: PlayerState): void {
  player.vy += C.GRAVITY;
  if (player.vy > C.MAX_FALL_SPEED) {
    player.vy = C.MAX_FALL_SPEED;
  }
}

/**
 * 移动玩家并进行 AABB 碰撞检测与响应。
 * @param player 待更新的玩家状态。
 * @param platforms 当前地图的平台列表。
 */
function moveAndCollide(player: PlayerState, platforms: Platform[]): void {
  player.x += player.vx;
  player.y += player.vy;

  // Clamp to left/right screen boundaries
  const halfW = C.PLAYER_WIDTH / 2;
  if (player.x < halfW) {
    player.x = halfW;
    player.vx = 0;
  } else if (player.x > C.CANVAS_WIDTH - halfW) {
    player.x = C.CANVAS_WIDTH - halfW;
    player.vx = 0;
  }

  for (const plat of platforms) {
    const px = plat.x;
    const py = plat.y;
    const pw = plat.width;
    const ph = plat.height;

    const playerLeft = player.x - C.PLAYER_WIDTH / 2;
    const playerRight = player.x + C.PLAYER_WIDTH / 2;
    const playerTop = player.y - C.PLAYER_HEIGHT;
    const playerBottom = player.y;

    if (playerRight > px && playerLeft < px + pw &&
      playerBottom > py && playerTop < py + ph) {

      const overlapBottom = playerBottom - py;
      const overlapTop = (py + ph) - playerTop;
      const overlapLeft = playerRight - px;
      const overlapRight = (px + pw) - playerLeft;

      const minOverlap = Math.min(overlapBottom, overlapTop, overlapLeft, overlapRight);

      if (minOverlap === overlapBottom && player.vy > 0) {
        player.y = py;
        player.vy = 0;
      } else if (minOverlap === overlapTop && player.vy < 0) {
        player.y = py + ph + C.PLAYER_HEIGHT;
        player.vy = 0;
      } else if (minOverlap === overlapLeft) {
        player.x = px - C.PLAYER_WIDTH / 2;
        player.vx = 0;
      } else if (minOverlap === overlapRight) {
        player.x = px + pw + C.PLAYER_WIDTH / 2;
        player.vx = 0;
      }
    }
  }
}

/**
 * 判断玩家是否站在平台上。
 * @param player 待检测的玩家状态。
 * @param platforms 当前地图的平台列表。
 * @returns 玩家是否着地。
 */
export function isOnGround(player: PlayerState, platforms: Platform[]): boolean {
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

/**
 * 检测近战攻击是否命中目标（基于当前连招步骤）。
 * @param attacker 攻击方玩家状态。
 * @param target 被攻击方玩家状态。
 * @returns 是否命中。
 */
export function checkMeleeHit(attacker: PlayerState, target: PlayerState): boolean {
  if (!target.alive || target.invincible > 0) return false;
  if (attacker.action !== PlayerAction.MELEE) return false;

  const charDef = CHARACTERS[attacker.characterType];
  const step = (attacker.comboStep + 3) % 4;
  const combo = charDef.meleeCombo[step];
  const { range, hitFrame } = combo;

  if (attacker.actionFrame > hitFrame || attacker.actionFrame < hitFrame - 2) return false;

  const dx = target.x - attacker.x;
  const dy = target.y - attacker.y;

  if (attacker.facing === 1 && dx > 0 && dx < range && Math.abs(dy) < C.PLAYER_HEIGHT) {
    return true;
  }
  if (attacker.facing === -1 && dx < 0 && -dx < range && Math.abs(dy) < C.PLAYER_HEIGHT) {
    return true;
  }

  return false;
}

/**
 * 对目标施加近战伤害和击退效果（基于当前连招步骤）。
 * @param attacker 攻击方玩家状态。
 * @param target 被攻击方玩家状态。
 */
export function applyMeleeDamage(attacker: PlayerState, target: PlayerState): void {
  const charDef = CHARACTERS[attacker.characterType];
  const step = (attacker.comboStep + 3) % 4;
  const combo = charDef.meleeCombo[step];
  const { damage, knockback } = combo;

  target.hp -= damage;
  target.action = PlayerAction.HURT;
  target.actionFrame = C.HURT_FRAMES;
  target.invincible = C.INVINCIBLE_FRAMES;

  const dx = target.x - attacker.x;
  const dir = dx >= 0 ? 1 : -1;
  target.vx = dir * knockback;
  target.vy = -knockback * 0.5;

  if (target.hp <= 0) {
    target.hp = 0;
    target.alive = false;
    target.action = PlayerAction.DEAD;
  }
}

/**
 * 检查玩家是否在当前帧应发射飞行物。
 * @param player 玩家状态。
 * @returns 是否应发射飞行物。
 */
export function shouldFireProjectile(player: PlayerState): boolean {
  if (player.action !== PlayerAction.RANGED) return false;
  const charDef = CHARACTERS[player.characterType];
  return player.actionFrame === charDef.rangedAttack.fireFrame;
}

/**
 * 创建飞行物实例。
 * @param player 发射飞行物的玩家。
 * @param nextId 飞行物 ID。
 * @returns 新的飞行物对象。
 */
export function createProjectile(player: PlayerState, nextId: number): Projectile {
  const charDef = CHARACTERS[player.characterType];
  const { damage, knockback, projectileSpeed, projectileSize } = charDef.rangedAttack;

  return {
    id: nextId,
    ownerId: player.id,
    characterType: player.characterType,
    x: player.x + player.facing * 20,
    y: player.y - C.PLAYER_HEIGHT / 2,
    vx: player.facing * projectileSpeed,
    vy: 0,
    damage,
    knockback,
    size: projectileSize,
    lifetime: C.PROJECTILE_MAX_LIFETIME,
  };
}

/**
 * 更新所有飞行物的位置和生命周期，检测碰撞。
 * @param projectiles 飞行物数组（会被修改）。
 * @param players 所有玩家列表。
 * @returns 需要移除的飞行物 ID 和命中事件。
 */
export function updateProjectiles(
  projectiles: Projectile[],
  players: PlayerState[],
): { hits: { projectile: Projectile; target: PlayerState }[]; expired: number[] } {
  const hits: { projectile: Projectile; target: PlayerState }[] = [];
  const expired: number[] = [];

  for (const proj of projectiles) {
    proj.x += proj.vx;
    proj.y += proj.vy;
    proj.lifetime--;

    if (proj.lifetime <= 0 ||
      proj.x < -100 || proj.x > C.CANVAS_WIDTH + 100 ||
      proj.y < -100 || proj.y > C.CANVAS_HEIGHT + 100) {
      expired.push(proj.id);
      continue;
    }

    for (const player of players) {
      if (!player.alive || player.id === proj.ownerId || player.invincible > 0) continue;

      const dx = player.x - proj.x;
      const dy = (player.y - C.PLAYER_HEIGHT / 2) - proj.y;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < proj.size + C.PLAYER_WIDTH / 2) {
        hits.push({ projectile: proj, target: player });
        expired.push(proj.id);
        break;
      }
    }
  }

  return { hits, expired };
}

/**
 * 对被飞行物命中的目标施加伤害。
 * @param projectile 命中的飞行物。
 * @param target 被命中的玩家。
 */
export function applyProjectileDamage(projectile: Projectile, target: PlayerState): void {
  target.hp -= projectile.damage;
  target.action = PlayerAction.HURT;
  target.actionFrame = C.HURT_FRAMES;
  target.invincible = C.INVINCIBLE_FRAMES;

  const dir = projectile.vx >= 0 ? 1 : -1;
  target.vx = dir * projectile.knockback;
  target.vy = -projectile.knockback * 0.4;

  if (target.hp <= 0) {
    target.hp = 0;
    target.alive = false;
    target.action = PlayerAction.DEAD;
  }
}

/**
 * 判断玩家是否超出地图死亡边界。
 * @param player 待检测的玩家状态。
 * @param boundary 地图死亡边界矩形。
 * @returns 玩家是否出界。
 */
export function isOutOfBounds(player: PlayerState, boundary: { top: number; bottom: number; left: number; right: number }): boolean {
  return player.y > boundary.bottom || player.y < boundary.top ||
    player.x < boundary.left || player.x > boundary.right;
}

/**
 * 更新移动平台的位置（基于正弦函数周期运动）。
 * @param platforms 平台列表。
 * @param tick 当前帧序号。
 */
export function updatePlatforms(platforms: Platform[], tick: number): void {
  for (const plat of platforms) {
    if (plat.moving) {
      const offset = Math.sin(tick * plat.moving.speed * 0.02) * plat.moving.range;
      if (plat.moving.axis === 'x') {
        plat.x += offset * 0.1;
      } else {
        plat.y += offset * 0.1;
      }
    }
  }
}
