import { PlayerState, Platform, InputState, PlayerAction, Vec2 } from './types';
import * as C from './constants';

export function applyInput(player: PlayerState, input: InputState, platforms: Platform[]): void {
  if (!player.alive) return;
  if (player.action === PlayerAction.HURT) {
    player.actionFrame--;
    if (player.actionFrame <= 0) {
      player.action = PlayerAction.IDLE;
    }
    applyGravity(player);
    moveAndCollide(player, platforms);
    return;
  }

  if (player.action === PlayerAction.DASH) {
    player.actionFrame--;
    if (player.actionFrame <= 0) {
      player.action = PlayerAction.IDLE;
      player.vx = 0;
    }
    moveAndCollide(player, platforms);
    return;
  }

  const isAttacking = player.action === PlayerAction.PUNCH ||
    player.action === PlayerAction.KICK ||
    player.action === PlayerAction.SLAM;

  if (isAttacking) {
    player.actionFrame--;
    if (player.action === PlayerAction.SLAM) {
      player.vy = C.SLAM_SPEED;
    }
    if (player.actionFrame <= 0) {
      player.action = PlayerAction.IDLE;
    }
    applyGravity(player);
    moveAndCollide(player, platforms);
    return;
  }

  if (player.dashCooldown > 0) player.dashCooldown--;
  if (player.attackCooldown > 0) player.attackCooldown--;
  if (player.invincible > 0) player.invincible--;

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

  // Dash
  if (input.dash && player.dashCooldown <= 0) {
    player.vx = C.DASH_SPEED * player.facing;
    player.action = PlayerAction.DASH;
    player.actionFrame = C.DASH_DURATION;
    player.dashCooldown = C.DASH_COOLDOWN;
    moveAndCollide(player, platforms);
    return;
  }

  // Attacks
  if (player.attackCooldown <= 0) {
    if (input.slam && !onGround) {
      player.action = PlayerAction.SLAM;
      player.actionFrame = C.SLAM_FRAMES;
      player.attackCooldown = C.ATTACK_COOLDOWN;
    } else if (input.punch) {
      player.action = PlayerAction.PUNCH;
      player.actionFrame = C.PUNCH_FRAMES;
      player.attackCooldown = C.ATTACK_COOLDOWN;
    } else if (input.kick) {
      player.action = PlayerAction.KICK;
      player.actionFrame = C.KICK_FRAMES;
      player.attackCooldown = C.ATTACK_COOLDOWN;
    }
  }

  applyGravity(player);
  moveAndCollide(player, platforms);

  if (onGround) {
    player.jumpsLeft = 2;
    if (!isAttacking) {
      player.action = Math.abs(player.vx) > 1 ? PlayerAction.RUN : PlayerAction.IDLE;
    }
  } else if (!isAttacking && player.action !== PlayerAction.JUMP) {
    player.action = PlayerAction.FALL;
  }
}

function applyGravity(player: PlayerState): void {
  player.vy += C.GRAVITY;
  if (player.vy > C.MAX_FALL_SPEED) {
    player.vy = C.MAX_FALL_SPEED;
  }
}

function moveAndCollide(player: PlayerState, platforms: Platform[]): void {
  player.x += player.vx;
  player.y += player.vy;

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

export function checkAttackHit(attacker: PlayerState, target: PlayerState): boolean {
  if (!target.alive || target.invincible > 0) return false;

  const isAttacking = attacker.action === PlayerAction.PUNCH ||
    attacker.action === PlayerAction.KICK ||
    attacker.action === PlayerAction.SLAM;

  if (!isAttacking) return false;

  let range: number;
  let hitFrame: number;
  if (attacker.action === PlayerAction.PUNCH) {
    range = C.PUNCH_RANGE;
    hitFrame = C.PUNCH_FRAMES - 5;
  } else if (attacker.action === PlayerAction.KICK) {
    range = C.KICK_RANGE;
    hitFrame = C.KICK_FRAMES - 7;
  } else {
    range = C.SLAM_RANGE;
    hitFrame = C.SLAM_FRAMES - 10;
  }

  if (attacker.actionFrame !== hitFrame) return false;

  const dx = target.x - attacker.x;
  const dy = target.y - attacker.y;
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (attacker.action === PlayerAction.SLAM) {
    return dist < range;
  }

  if (attacker.facing === 1 && dx > 0 && dx < range && Math.abs(dy) < C.PLAYER_HEIGHT) {
    return true;
  }
  if (attacker.facing === -1 && dx < 0 && -dx < range && Math.abs(dy) < C.PLAYER_HEIGHT) {
    return true;
  }

  return false;
}

export function applyDamage(attacker: PlayerState, target: PlayerState): void {
  let damage: number;
  let knockback: number;

  switch (attacker.action) {
    case PlayerAction.PUNCH:
      damage = C.PUNCH_DAMAGE;
      knockback = C.PUNCH_KNOCKBACK;
      break;
    case PlayerAction.KICK:
      damage = C.KICK_DAMAGE;
      knockback = C.KICK_KNOCKBACK;
      break;
    case PlayerAction.SLAM:
      damage = C.SLAM_DAMAGE;
      knockback = C.SLAM_KNOCKBACK;
      break;
    default:
      return;
  }

  target.hp -= damage;
  target.action = PlayerAction.HURT;
  target.actionFrame = C.HURT_FRAMES;
  target.invincible = C.INVINCIBLE_FRAMES;

  const dx = target.x - attacker.x;
  const dir = dx >= 0 ? 1 : -1;

  if (attacker.action === PlayerAction.SLAM) {
    target.vx = dir * knockback * 0.5;
    target.vy = -knockback;
  } else {
    target.vx = dir * knockback;
    target.vy = -knockback * 0.5;
  }

  if (target.hp <= 0) {
    target.hp = 0;
    target.alive = false;
    target.action = PlayerAction.DEAD;
  }
}

export function isOutOfBounds(player: PlayerState, boundary: { top: number; bottom: number; left: number; right: number }): boolean {
  return player.y > boundary.bottom || player.y < boundary.top ||
    player.x < boundary.left || player.x > boundary.right;
}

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
