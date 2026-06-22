/**
 * @fileoverview 房间管理模块，负责玩家加入/离开、角色选择、消息广播和游戏生命周期。
 */

import { WebSocket } from 'ws';
import { Player } from './Player';
import { GameLoop } from './GameLoop';
import { MessageType, RoomInfo, CharacterType } from '../shared/types';

const BOT_NAMES = ['Bot_Alpha', 'Bot_Beta', 'Bot_Gamma'];
const BOT_CHARACTERS: CharacterType[] = [CharacterType.ASSASSIN, CharacterType.MAGE, CharacterType.ARCHER, CharacterType.SWORDSMAN];
let botIdCounter = 0;

/** 游戏房间，管理房间内玩家连接和游戏循环。 */
export class Room {
  code: string;
  players: Map<string, { player: Player; ws: WebSocket | null }> = new Map();
  hostId: string;
  maxPlayers: number = 4;
  gameLoop: GameLoop | null = null;
  started: boolean = false;

  /**
   * @param code 4 位房间码。
   * @param hostId 房主玩家 ID。
   */
  constructor(code: string, hostId: string) {
    this.code = code;
    this.hostId = hostId;
  }

  /**
   * 添加玩家到房间。
   * @param id 玩家 ID。
   * @param name 玩家名称。
   * @param ws 玩家的 WebSocket 连接。
   * @returns 是否成功加入（房间已满或已开始则失败）。
   */
  addPlayer(id: string, name: string, ws: WebSocket): boolean {
    if (this.players.size >= this.maxPlayers || this.started) return false;
    const player = new Player(id, name, this.players.size);
    this.players.set(id, { player, ws });
    this.broadcastRoomInfo();
    return true;
  }

  /**
   * 移除玩家，若房间为空则返回 true 表示可销毁。
   * @param id 待移除的玩家 ID。
   * @returns 房间是否已空。
   */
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

  /**
   * 处理角色选择。
   * @param playerId 玩家 ID。
   * @param characterType 选择的角色类型。
   */
  handleSelectCharacter(playerId: string, characterType: CharacterType): void {
    const entry = this.players.get(playerId);
    if (entry && !this.started) {
      entry.player.setCharacter(characterType);
      this.broadcastRoomInfo();
    }
  }

  /**
   * 添加机器人玩家到房间。
   * @returns 是否成功添加。
   */
  addBot(): boolean {
    if (this.players.size >= this.maxPlayers || this.started) return false;
    const botId = `bot_${++botIdCounter}`;
    const botName = BOT_NAMES[(botIdCounter - 1) % BOT_NAMES.length];
    const charType = BOT_CHARACTERS[(botIdCounter - 1) % BOT_CHARACTERS.length];
    const player = new Player(botId, botName, this.players.size, charType, true);
    this.players.set(botId, { player, ws: null as any });
    this.broadcastRoomInfo();
    return true;
  }

  /** 启动游戏循环（需至少 2 名玩家）。 */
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

  /**
   * 处理玩家输入消息，单次触发输入使用 OR 合并防止丢失。
   * @param playerId 发送输入的玩家 ID。
   * @param input 客户端输入数据。
   */
  handleInput(playerId: string, input: any): void {
    const entry = this.players.get(playerId);
    if (entry && this.gameLoop) {
      entry.player.input.left = input.left;
      entry.player.input.right = input.right;
      entry.player.input.jump = entry.player.input.jump || input.jump;
      entry.player.input.melee = entry.player.input.melee || input.melee;
      entry.player.input.ranged = entry.player.input.ranged || input.ranged;
      entry.player.input.dodge = entry.player.input.dodge || input.dodge;
    }
  }

  /**
   * 向房间内所有玩家广播消息。
   * @param message 待广播的消息对象。
   */
  broadcast(message: any): void {
    const data = JSON.stringify(message);
    for (const { ws } of this.players.values()) {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(data);
      }
    }
  }

  /**
   * 向指定玩家发送消息。
   * @param playerId 目标玩家 ID。
   * @param message 待发送的消息对象。
   */
  send(playerId: string, message: any): void {
    const entry = this.players.get(playerId);
    if (entry && entry.ws && entry.ws.readyState === WebSocket.OPEN) {
      entry.ws.send(JSON.stringify(message));
    }
  }

  /** 广播当前房间信息给所有玩家。 */
  broadcastRoomInfo(): void {
    const info: RoomInfo = {
      code: this.code,
      players: Array.from(this.players.values()).map(({ player }) => ({
        id: player.id,
        name: player.name,
        color: player.state.color,
        characterType: player.characterType,
      })),
      hostId: this.hostId,
      maxPlayers: this.maxPlayers,
    };
    this.broadcast({ type: MessageType.ROOM_JOINED, payload: info });
  }

  /** 销毁房间，停止游戏循环。 */
  destroy(): void {
    if (this.gameLoop) {
      this.gameLoop.stop();
    }
  }
}
