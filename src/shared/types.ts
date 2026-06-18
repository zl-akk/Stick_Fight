export interface Vec2 {
  x: number;
  y: number;
}

export interface Platform {
  x: number;
  y: number;
  width: number;
  height: number;
  moving?: {
    axis: 'x' | 'y';
    range: number;
    speed: number;
  };
}

export interface GameMap {
  name: string;
  platforms: Platform[];
  spawnPoints: Vec2[];
  deathBoundary: { top: number; bottom: number; left: number; right: number };
}

export enum PlayerAction {
  IDLE = 'idle',
  RUN = 'run',
  JUMP = 'jump',
  FALL = 'fall',
  PUNCH = 'punch',
  KICK = 'kick',
  SLAM = 'slam',
  DASH = 'dash',
  HURT = 'hurt',
  DEAD = 'dead',
}

export interface PlayerState {
  id: string;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  action: PlayerAction;
  actionFrame: number;
  jumpsLeft: number;
  dashCooldown: number;
  attackCooldown: number;
  invincible: number;
  score: number;
  color: string;
  alive: boolean;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  punch: boolean;
  kick: boolean;
  slam: boolean;
  dash: boolean;
}

export interface GameState {
  players: PlayerState[];
  platforms: Platform[];
  mapName: string;
  round: number;
  maxRounds: number;
  roundState: 'waiting' | 'countdown' | 'playing' | 'roundEnd' | 'gameEnd';
  countdown: number;
  tick: number;
  winner?: string;
}

export enum MessageType {
  JOIN_ROOM = 'joinRoom',
  CREATE_ROOM = 'createRoom',
  ROOM_JOINED = 'roomJoined',
  ROOM_CREATED = 'roomCreated',
  PLAYER_JOINED = 'playerJoined',
  PLAYER_LEFT = 'playerLeft',
  START_GAME = 'startGame',
  GAME_STARTED = 'gameStarted',
  INPUT = 'input',
  STATE_UPDATE = 'stateUpdate',
  ROUND_END = 'roundEnd',
  GAME_END = 'gameEnd',
  ERROR = 'error',
}

export interface Message {
  type: MessageType;
  payload: any;
}

export interface RoomInfo {
  code: string;
  players: { id: string; name: string; color: string }[];
  hostId: string;
  maxPlayers: number;
}
