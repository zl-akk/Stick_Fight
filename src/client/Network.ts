import { MessageType, Message, GameState, RoomInfo } from '../shared/types';

export class Network {
  private ws: WebSocket | null = null;
  private messageHandlers: Map<MessageType, (payload: any) => void> = new Map();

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

  on(type: MessageType, handler: (payload: any) => void): void {
    this.messageHandlers.set(type, handler);
  }

  send(type: MessageType, payload: any): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type, payload }));
    }
  }

  createRoom(name: string): void {
    this.send(MessageType.CREATE_ROOM, { name });
  }

  joinRoom(code: string, name: string): void {
    this.send(MessageType.JOIN_ROOM, { code, name });
  }

  startGame(): void {
    this.send(MessageType.START_GAME, {});
  }

  sendInput(input: any): void {
    this.send(MessageType.INPUT, input);
  }
}
