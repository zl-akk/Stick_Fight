import { Network } from './Network';
import { Input } from './Input';
import { Renderer } from './Renderer';
import { GameState, MessageType, RoomInfo } from '../shared/types';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../shared/constants';

class Game {
  private network: Network;
  private input: Input;
  private renderer: Renderer;
  private playerId: string = '';
  private gameState: GameState | null = null;
  private running: boolean = false;

  private lobby: HTMLElement;
  private roomView: HTMLElement;
  private errorMsg: HTMLElement;
  private canvas: HTMLCanvasElement;

  constructor() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.network = new Network();
    this.input = new Input(this.canvas);
    this.renderer = new Renderer(this.canvas);

    this.lobby = document.getElementById('lobby')!;
    this.roomView = document.getElementById('room-view')!;
    this.errorMsg = document.getElementById('error-msg')!;

    this.setupUI();
    this.setupNetwork();
    this.setupResize();
    this.connect();
  }

  private setupResize(): void {
    const resize = () => {
      const container = document.getElementById('game-container')!;
      const w = window.innerWidth;
      const h = window.innerHeight;
      container.style.width = w + 'px';
      container.style.height = h + 'px';
    };
    window.addEventListener('resize', resize);
    resize();
  }

  private setupUI(): void {
    const nameInput = document.getElementById('player-name') as HTMLInputElement;
    const roomInput = document.getElementById('room-input') as HTMLInputElement;
    const btnCreate = document.getElementById('btn-create') as HTMLButtonElement;
    const btnJoin = document.getElementById('btn-join') as HTMLButtonElement;
    const btnStart = document.getElementById('btn-start') as HTMLButtonElement;

    nameInput.value = 'Player' + Math.floor(Math.random() * 999);

    btnCreate.addEventListener('click', () => {
      const name = nameInput.value.trim() || 'Player';
      this.network.createRoom(name);
    });

    btnJoin.addEventListener('click', () => {
      const name = nameInput.value.trim() || 'Player';
      const code = roomInput.value.trim().toUpperCase();
      if (code.length !== 4) {
        this.showError('Enter a 4-character room code');
        return;
      }
      this.network.joinRoom(code, name);
    });

    btnStart.addEventListener('click', () => {
      this.network.startGame();
    });
  }

  private setupNetwork(): void {
    this.network.on(MessageType.ROOM_CREATED, (payload) => {
      this.playerId = payload.playerId;
      this.showRoom(payload.code, true);
    });

    this.network.on(MessageType.ROOM_JOINED, (payload) => {
      if (payload.playerId) {
        this.playerId = payload.playerId;
      }
      if (payload.code) {
        this.updateRoomInfo(payload as RoomInfo);
      }
    });

    this.network.on(MessageType.GAME_STARTED, () => {
      this.startGame();
    });

    this.network.on(MessageType.STATE_UPDATE, (state: GameState) => {
      this.gameState = state;
    });

    this.network.on(MessageType.ERROR, (payload) => {
      this.showError(payload.message);
    });
  }

  private async connect(): Promise<void> {
    try {
      await this.network.connect();
    } catch {
      this.showError('Cannot connect to server');
    }
  }

  private showRoom(code: string, isHost: boolean): void {
    this.lobby.style.display = 'none';
    this.roomView.style.display = 'flex';
    document.getElementById('room-code')!.textContent = code;
    const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    if (isHost) {
      btnStart.style.display = 'block';
    }
  }

  private updateRoomInfo(info: RoomInfo): void {
    this.showRoom(info.code, info.hostId === this.playerId);
    const list = document.getElementById('player-list')!;
    list.innerHTML = '';
    for (const p of info.players) {
      const li = document.createElement('li');
      li.textContent = p.name + (p.id === info.hostId ? ' (Host)' : '');
      li.style.borderColor = p.color;
      list.appendChild(li);
    }
    const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    btnStart.disabled = info.players.length < 2;
  }

  private startGame(): void {
    this.lobby.style.display = 'none';
    this.roomView.style.display = 'none';
    this.running = true;
    this.gameLoop();
  }

  private gameLoop(): void {
    if (!this.running) return;

    const inputState = this.input.getState();
    this.network.sendInput(inputState);

    if (this.gameState) {
      this.renderer.render(this.gameState, this.playerId, this.input.touchState, this.input.getButtons());
    }

    requestAnimationFrame(() => this.gameLoop());
  }

  private showError(msg: string): void {
    this.errorMsg.textContent = msg;
    setTimeout(() => { this.errorMsg.textContent = ''; }, 3000);
  }
}

new Game();
