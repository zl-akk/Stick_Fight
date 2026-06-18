import { WebSocket } from 'ws';
import { Player } from './Player';
import { GameLoop } from './GameLoop';
import { MessageType, RoomInfo } from '../shared/types';

export class Room {
  code: string;
  players: Map<string, { player: Player; ws: WebSocket }> = new Map();
  hostId: string;
  maxPlayers: number = 4;
  gameLoop: GameLoop | null = null;
  started: boolean = false;

  constructor(code: string, hostId: string) {
    this.code = code;
    this.hostId = hostId;
  }

  addPlayer(id: string, name: string, ws: WebSocket): boolean {
    if (this.players.size >= this.maxPlayers || this.started) return false;
    const player = new Player(id, name, this.players.size);
    this.players.set(id, { player, ws });
    this.broadcastRoomInfo();
    return true;
  }

  removePlayer(id: string): boolean {
    this.players.delete(id);
    if (this.players.size === 0) return true;

    if (id === this.hostId) {
      this.hostId = this.players.keys().next().value!;
    }

    if (this.started && this.gameLoop) {
      this.gameLoop.removePlayer(id);
    }

    this.broadcastRoomInfo();
    return this.players.size === 0;
  }

  startGame(): void {
    if (this.players.size < 2) return;
    this.started = true;
    const players = Array.from(this.players.values()).map(p => p.player);
    this.gameLoop = new GameLoop(players, (state) => {
      this.broadcast({ type: MessageType.STATE_UPDATE, payload: state });
    });
    this.broadcast({ type: MessageType.GAME_STARTED, payload: {} });
    this.gameLoop.start();
  }

  handleInput(playerId: string, input: any): void {
    const entry = this.players.get(playerId);
    if (entry && this.gameLoop) {
      entry.player.input = input;
    }
  }

  broadcast(message: any): void {
    const data = JSON.stringify(message);
    for (const { ws } of this.players.values()) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(data);
      }
    }
  }

  send(playerId: string, message: any): void {
    const entry = this.players.get(playerId);
    if (entry && entry.ws.readyState === WebSocket.OPEN) {
      entry.ws.send(JSON.stringify(message));
    }
  }

  broadcastRoomInfo(): void {
    const info: RoomInfo = {
      code: this.code,
      players: Array.from(this.players.values()).map(({ player }) => ({
        id: player.id,
        name: player.name,
        color: player.state.color,
      })),
      hostId: this.hostId,
      maxPlayers: this.maxPlayers,
    };
    this.broadcast({ type: MessageType.ROOM_JOINED, payload: info });
  }

  destroy(): void {
    if (this.gameLoop) {
      this.gameLoop.stop();
    }
  }
}
