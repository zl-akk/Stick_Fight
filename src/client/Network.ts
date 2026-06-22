/**
 * @fileoverview WebSocket 客户端网络层，封装连接管理和消息收发。
 */

import { MessageType, Message, CharacterType } from '../shared/types';

/** WebSocket 网络客户端，提供类型化的消息发送和事件监听。 */
export class Network {
  private ws: WebSocket | null = null;
  private messageHandlers: Map<MessageType, (payload: any) => void> = new Map();

  /**
   * 建立 WebSocket 连接，自动根据页面协议选择 ws/wss。
   * @returns 连接成功时 resolve。
   */
  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      this.ws = new WebSocket(`${protocol}//${window.location.host}`);

      this.ws.onopen = () => resolve();
      this.ws.onerror = () => reject(new Error('Connection failed'));

      this.ws.onmessage = (event) => {
        const msg: Message = JSON.parse(event.data);
        const handler = this.messageHandlers.get(msg.type);
        if (handler) handler(msg.payload);
      };

      this.ws.onclose = () => {
        const handler = this.messageHandlers.get(MessageType.ERROR);
        if (handler) handler({ message: 'Disconnected from server' });
      };
    });
  }

  /**
   * 注册消息类型的处理回调。
   * @param type 消息类型。
   * @param handler 回调函数。
   */
  on(type: MessageType, handler: (payload: any) => void): void {
    this.messageHandlers.set(type, handler);
  }

  /**
   * 发送消息到服务端。
   * @param type 消息类型。
   * @param payload 消息负载。
   */
  send(type: MessageType, payload: any): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, payload }));
    }
  }

  /**
   * 发送创建房间请求。
   * @param name 玩家名称。
   */
  createRoom(name: string): void {
    this.send(MessageType.CREATE_ROOM, { name });
  }

  /**
   * 发送加入房间请求。
   * @param code 4 位房间码。
   * @param name 玩家名称。
   */
  joinRoom(code: string, name: string): void {
    this.send(MessageType.JOIN_ROOM, { code, name });
  }

  /**
   * 发送角色选择。
   * @param characterType 选择的角色类型。
   */
  selectCharacter(characterType: CharacterType): void {
    this.send(MessageType.SELECT_CHARACTER, { characterType });
  }

  /** 发送开始游戏请求（仅房主可触发）。 */
  startGame(): void {
    this.send(MessageType.START_GAME, {});
  }

  /** 发送添加机器人请求（仅房主可触发）。 */
  addBot(): void {
    this.send(MessageType.ADD_BOT, {});
  }

  /**
   * 发送玩家输入到服务端。
   * @param input 当前帧的输入状态。
   */
  sendInput(input: any): void {
    this.send(MessageType.INPUT, input);
  }
}
