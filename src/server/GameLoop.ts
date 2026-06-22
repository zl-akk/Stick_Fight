/**
 * @fileoverview 服务端权威游戏循环，以 60 tick/s 运行物理模拟并广播状态。
 */

import { Player } from './Player';
import { GameState, Platform, PlayerAction, Projectile } from '../shared/types';
import {
  applyInput, checkMeleeHit, applyMeleeDamage, isOutOfBounds,
  updatePlatforms, shouldFireProjectile, createProjectile,
  updateProjectiles, applyProjectileDamage,
} from '../shared/physics';
import { generateBotInput } from './BotAI';
import { MAPS } from '../shared/maps';
import * as C from '../shared/constants';

/** 服务端权威游戏循环，负责物理模拟、攻击判定和回合管理。 */
export class GameLoop {
  private players: Player[];
  private platforms: Platform[];
  private projectiles: Projectile[] = [];
  private nextProjectileId: number = 0;
  private mapIndex: number;
  private round: number = 1;
  private roundState: 'countdown' | 'playing' | 'roundEnd' | 'gameEnd' = 'countdown';
  private countdown: number = C.COUNTDOWN_SECONDS * C.TICK_RATE;
  private roundEndTimer: number = 0;
  private tick: number = 0;
  private interval: ReturnType<typeof setInterval> | null = null;
  private onStateUpdate: (state: GameState) => void;

  /**
   * @param players 参与游戏的玩家列表。
   * @param onStateUpdate 每帧状态更新回调，用于广播给客户端。
   */
  constructor(players: Player[], onStateUpdate: (state: GameState) => void) {
    this.players = players;
    this.mapIndex = Math.floor(Math.random() * MAPS.length);
    this.platforms = JSON.parse(JSON.stringify(MAPS[this.mapIndex].platforms));
    this.onStateUpdate = onStateUpdate;
    this.resetRound();
  }

  /** 启动游戏循环定时器。 */
  start(): void {
    this.interval = setInterval(() => this.update(), C.TICK_MS);
  }

  /** 停止游戏循环定时器。 */
  stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  /**
   * 将玩家标记为死亡（用于玩家中途离开）。
   * @param id 离开的玩家 ID。
   */
  removePlayer(id: string): void {
    const idx = this.players.findIndex(p => p.id === id);
    if (idx !== -1) {
      this.players[idx].state.alive = false;
      this.players[idx].state.action = PlayerAction.DEAD;
    }
  }

  /** 重置当前回合，将所有玩家放置到出生点。 */
  private resetRound(): void {
    const map = MAPS[this.mapIndex];
    this.platforms = JSON.parse(JSON.stringify(map.platforms));
    this.projectiles = [];
    for (let i = 0; i < this.players.length; i++) {
      const spawn = map.spawnPoints[i % map.spawnPoints.length];
      this.players[i].reset(spawn.x, spawn.y);
    }
    this.roundState = 'countdown';
    this.countdown = C.COUNTDOWN_SECONDS * C.TICK_RATE;
  }

  /** 每 tick 执行一次，驱动游戏逻辑。 */
  private update(): void {
    this.tick++;

    if (this.roundState === 'countdown') {
      this.countdown--;
      if (this.countdown <= 0) {
        this.roundState = 'playing';
      }
      this.broadcastState();
      return;
    }

    if (this.roundState === 'roundEnd') {
      this.roundEndTimer--;
      if (this.roundEndTimer <= 0) {
        this.round++;
        if (this.round > C.MAX_ROUNDS) {
          this.roundState = 'gameEnd';
        } else {
          this.mapIndex = (this.mapIndex + 1) % MAPS.length;
          this.resetRound();
        }
      }
      this.broadcastState();
      return;
    }

    if (this.roundState === 'gameEnd') {
      this.broadcastState();
      return;
    }

    updatePlatforms(this.platforms, this.tick);

    // Generate bot inputs
    const playerStatesForAI = this.players.map(p => p.state);
    for (const player of this.players) {
      if (player.isBot && player.state.alive) {
        generateBotInput(player, playerStatesForAI, this.platforms);
      }
    }

    for (const player of this.players) {
      if (!player.state.alive) continue;
      applyInput(player.state, player.input, this.platforms);

      // Check if player should fire a projectile this frame
      if (shouldFireProjectile(player.state)) {
        this.projectiles.push(createProjectile(player.state, this.nextProjectileId++));
      }

      // Reset one-shot inputs
      player.input.jump = false;
      player.input.melee = false;
      player.input.ranged = false;
      player.input.dodge = false;
    }

    // Check melee attacks
    for (const attacker of this.players) {
      if (!attacker.state.alive) continue;
      for (const target of this.players) {
        if (attacker === target || !target.state.alive) continue;
        if (checkMeleeHit(attacker.state, target.state)) {
          applyMeleeDamage(attacker.state, target.state);
        }
      }
    }

    // Update projectiles and check hits
    const playerStates = this.players.map(p => p.state);
    const { hits, expired } = updateProjectiles(this.projectiles, playerStates);

    for (const { projectile, target } of hits) {
      applyProjectileDamage(projectile, target);
    }

    this.projectiles = this.projectiles.filter(p => !expired.includes(p.id));

    // Check boundaries
    const map = MAPS[this.mapIndex];
    for (const player of this.players) {
      if (!player.state.alive) continue;
      const boundary = map.deathBoundary;
      // Bottom: wrap to top
      if (player.state.y > boundary.bottom) {
        player.state.y = boundary.top;
      }
      // Left/right: clamp as solid walls
      if (player.state.x < boundary.left) {
        player.state.x = boundary.left;
        player.state.vx = 0;
      } else if (player.state.x > boundary.right) {
        player.state.x = boundary.right;
        player.state.vx = 0;
      }
    }

    // Check round end
    const alive = this.players.filter(p => p.state.alive);
    if (alive.length <= 1) {
      if (alive.length === 1) {
        alive[0].state.score++;
      }
      this.roundState = 'roundEnd';
      this.roundEndTimer = C.ROUND_END_DELAY;
    }

    this.broadcastState();
  }

  /** 构造并广播当前帧的完整游戏状态。 */
  private broadcastState(): void {
    const winner = this.roundState === 'gameEnd'
      ? this.players.reduce((a, b) => a.state.score > b.state.score ? a : b).name
      : undefined;

    const state: GameState = {
      players: this.players.map(p => ({ ...p.state })),
      platforms: this.platforms,
      projectiles: this.projectiles.map(p => ({ ...p })),
      mapName: MAPS[this.mapIndex].name,
      round: this.round,
      maxRounds: C.MAX_ROUNDS,
      roundState: this.roundState,
      countdown: Math.ceil(this.countdown / C.TICK_RATE),
      tick: this.tick,
      winner,
    };
    this.onStateUpdate(state);
  }
}
