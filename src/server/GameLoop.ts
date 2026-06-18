import { Player } from './Player';
import { GameState, Platform, PlayerAction } from '../shared/types';
import { applyInput, checkAttackHit, applyDamage, isOutOfBounds, updatePlatforms } from '../shared/physics';
import { MAPS } from '../shared/maps';
import * as C from '../shared/constants';

export class GameLoop {
  private players: Player[];
  private platforms: Platform[];
  private mapIndex: number;
  private round: number = 1;
  private roundState: 'countdown' | 'playing' | 'roundEnd' | 'gameEnd' = 'countdown';
  private countdown: number = C.COUNTDOWN_SECONDS * C.TICK_RATE;
  private roundEndTimer: number = 0;
  private tick: number = 0;
  private interval: ReturnType<typeof setInterval> | null = null;
  private onStateUpdate: (state: GameState) => void;

  constructor(players: Player[], onStateUpdate: (state: GameState) => void) {
    this.players = players;
    this.mapIndex = Math.floor(Math.random() * MAPS.length);
    this.platforms = JSON.parse(JSON.stringify(MAPS[this.mapIndex].platforms));
    this.onStateUpdate = onStateUpdate;
    this.resetRound();
  }

  start(): void {
    this.interval = setInterval(() => this.update(), C.TICK_MS);
  }

  stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
  }

  removePlayer(id: string): void {
    const idx = this.players.findIndex(p => p.id === id);
    if (idx !== -1) {
      this.players[idx].state.alive = false;
      this.players[idx].state.action = PlayerAction.DEAD;
    }
  }

  private resetRound(): void {
    const map = MAPS[this.mapIndex];
    this.platforms = JSON.parse(JSON.stringify(map.platforms));
    for (let i = 0; i < this.players.length; i++) {
      const spawn = map.spawnPoints[i % map.spawnPoints.length];
      this.players[i].reset(spawn.x, spawn.y);
    }
    this.roundState = 'countdown';
    this.countdown = C.COUNTDOWN_SECONDS * C.TICK_RATE;
  }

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

    for (const player of this.players) {
      if (!player.state.alive) continue;
      applyInput(player.state, player.input, this.platforms);

      // Reset one-shot inputs
      player.input.jump = false;
      player.input.punch = false;
      player.input.kick = false;
      player.input.slam = false;
      player.input.dash = false;
    }

    // Check attacks
    for (const attacker of this.players) {
      if (!attacker.state.alive) continue;
      for (const target of this.players) {
        if (attacker === target || !target.state.alive) continue;
        if (checkAttackHit(attacker.state, target.state)) {
          applyDamage(attacker.state, target.state);
        }
      }
    }

    // Check out of bounds
    const map = MAPS[this.mapIndex];
    for (const player of this.players) {
      if (!player.state.alive) continue;
      if (isOutOfBounds(player.state, map.deathBoundary)) {
        player.state.alive = false;
        player.state.action = PlayerAction.DEAD;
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

  private broadcastState(): void {
    const winner = this.roundState === 'gameEnd'
      ? this.players.reduce((a, b) => a.state.score > b.state.score ? a : b).name
      : undefined;

    const state: GameState = {
      players: this.players.map(p => ({ ...p.state })),
      platforms: this.platforms,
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
