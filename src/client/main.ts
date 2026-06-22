/**
 * @fileoverview 客户端入口，初始化游戏实例并管理大厅 UI 与游戏循环。
 */

import { Network } from './Network';
import { Input } from './Input';
import { Renderer } from './Renderer';
import { GameState, MessageType, RoomInfo, CharacterType } from '../shared/types';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from '../shared/constants';

/** 客户端游戏主类，协调网络、输入、渲染和 UI 状态。 */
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

  /** 设置画布容器自适应窗口大小。 */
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

  /** 绑定大厅 UI 按钮事件。 */
  private setupUI(): void {
    const nameInput = document.getElementById('player-name') as HTMLInputElement;
    const roomInput = document.getElementById('room-input') as HTMLInputElement;
    const btnCreate = document.getElementById('btn-create') as HTMLButtonElement;
    const btnJoin = document.getElementById('btn-join') as HTMLButtonElement;
    const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    const btnAddBot = document.getElementById('btn-add-bot') as HTMLButtonElement;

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

    btnAddBot.addEventListener('click', () => {
      this.network.addBot();
    });

    const charButtons = document.querySelectorAll('.char-btn');
    charButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        charButtons.forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        const charType = (btn as HTMLElement).dataset.char as CharacterType;
        this.network.selectCharacter(charType);
      });
    });
  }

  /** 注册网络消息处理回调。 */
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

  /** 连接到 WebSocket 服务端。 */
  private async connect(): Promise<void> {
    try {
      await this.network.connect();
    } catch {
      this.showError('Cannot connect to server');
    }
  }

  /**
   * 切换到房间等待界面。
   * @param code 房间码。
   * @param isHost 当前玩家是否为房主。
   */
  private showRoom(code: string, isHost: boolean): void {
    this.lobby.style.display = 'none';
    this.roomView.style.display = 'flex';
    document.getElementById('room-code')!.textContent = code;
    const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    const btnAddBot = document.getElementById('btn-add-bot') as HTMLButtonElement;
    if (isHost) {
      btnStart.style.display = 'block';
      btnAddBot.style.display = 'block';
    }
  }

  /**
   * 更新房间玩家列表显示。
   * @param info 房间信息。
   */
  private updateRoomInfo(info: RoomInfo): void {
    this.showRoom(info.code, info.hostId === this.playerId);
    const list = document.getElementById('player-list')!;
    list.innerHTML = '';
    const charNames: Record<string, string> = {
      swordsman: '剑客', assassin: '刺客', mage: '法师', archer: '弓箭手',
    };
    for (const p of info.players) {
      const li = document.createElement('li');
      const charLabel = charNames[p.characterType] || p.characterType;
      li.textContent = `${p.name} [${charLabel}]` + (p.id === info.hostId ? ' (Host)' : '');
      li.style.borderColor = p.color;
      list.appendChild(li);
    }
    const btnStart = document.getElementById('btn-start') as HTMLButtonElement;
    const btnAddBot = document.getElementById('btn-add-bot') as HTMLButtonElement;
    btnStart.disabled = info.players.length < 2;
    btnAddBot.disabled = info.players.length >= info.maxPlayers;
  }

  /** 隐藏大厅 UI 并启动游戏渲染循环。 */
  private startGame(): void {
    this.lobby.style.display = 'none';
    this.roomView.style.display = 'none';
    this.running = true;
    this.gameLoop();
  }

  /** 客户端主循环：采集输入、发送到服务端、渲染最新状态。 */
  private gameLoop(): void {
    if (!this.running) return;

    const inputState = this.input.getState();
    this.network.sendInput(inputState);

    if (this.gameState) {
      this.renderer.render(this.gameState, this.playerId, this.input.touchState, this.input.getButtons());
    }

    requestAnimationFrame(() => this.gameLoop());
  }

  /**
   * 显示错误提示（3 秒后自动消失）。
   * @param msg 错误信息。
   */
  private showError(msg: string): void {
    this.errorMsg.textContent = msg;
    setTimeout(() => { this.errorMsg.textContent = ''; }, 3000);
  }
}

new Game();
