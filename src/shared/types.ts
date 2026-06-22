/** 二维向量。 */
export interface Vec2 {
  x: number;
  y: number;
}

/** 游戏平台（地面/浮空台）定义。 */
export interface Platform {
  x: number;
  y: number;
  width: number;
  height: number;
  /** 可选的移动属性，定义平台沿轴周期性位移。 */
  moving?: {
    axis: 'x' | 'y';
    range: number;
    speed: number;
  };
}

/** 游戏地图定义，包含平台布局、出生点和死亡边界。 */
export interface GameMap {
  name: string;
  platforms: Platform[];
  spawnPoints: Vec2[];
  deathBoundary: { top: number; bottom: number; left: number; right: number };
}

/** 角色职业类型枚举。 */
export enum CharacterType {
  ASSASSIN = 'assassin',
  SWORDSMAN = 'swordsman',
  MAGE = 'mage',
  ARCHER = 'archer',
}

/** 玩家动作状态枚举。 */
export enum PlayerAction {
  IDLE = 'idle',
  RUN = 'run',
  JUMP = 'jump',
  FALL = 'fall',
  MELEE = 'melee',
  RANGED = 'ranged',
  DODGE = 'dodge',
  HURT = 'hurt',
  DEAD = 'dead',
}

/** 玩家完整状态，用于服务端权威同步和客户端渲染。 */
export interface PlayerState {
  id: string;
  name: string;
  characterType: CharacterType;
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
  attackCooldown: number;
  rangedCooldown: number;
  comboStep: number;
  comboTimer: number;
  invincible: number;
  dodgeCooldown: number;
  score: number;
  color: string;
  alive: boolean;
}

/** 玩家输入状态，客户端采集后发送至服务端。 */
export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  melee: boolean;
  ranged: boolean;
  dodge: boolean;
}

/** 飞行物（远程攻击投射物）状态。 */
export interface Projectile {
  id: number;
  ownerId: string;
  characterType: CharacterType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  damage: number;
  knockback: number;
  size: number;
  lifetime: number;
}

/** 每帧广播的完整游戏状态。 */
export interface GameState {
  players: PlayerState[];
  platforms: Platform[];
  projectiles: Projectile[];
  mapName: string;
  round: number;
  maxRounds: number;
  roundState: 'waiting' | 'countdown' | 'playing' | 'roundEnd' | 'gameEnd';
  countdown: number;
  tick: number;
  winner?: string;
}

/** WebSocket 消息类型枚举，定义客户端与服务端的通信协议。 */
export enum MessageType {
  JOIN_ROOM = 'joinRoom',
  CREATE_ROOM = 'createRoom',
  ROOM_JOINED = 'roomJoined',
  ROOM_CREATED = 'roomCreated',
  PLAYER_JOINED = 'playerJoined',
  PLAYER_LEFT = 'playerLeft',
  SELECT_CHARACTER = 'selectCharacter',
  ADD_BOT = 'addBot',
  START_GAME = 'startGame',
  GAME_STARTED = 'gameStarted',
  INPUT = 'input',
  STATE_UPDATE = 'stateUpdate',
  ROUND_END = 'roundEnd',
  GAME_END = 'gameEnd',
  ERROR = 'error',
}

/** WebSocket 消息结构。 */
export interface Message {
  type: MessageType;
  payload: any;
}

/** 房间信息，用于大厅展示和房间状态同步。 */
export interface RoomInfo {
  code: string;
  players: { id: string; name: string; color: string; characterType: CharacterType }[];
  hostId: string;
  maxPlayers: number;
}
