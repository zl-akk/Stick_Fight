/**
 * @fileoverview 游戏全局常量配置，包括物理参数、攻击数值和游戏规则。
 */

/** 服务端游戏循环帧率（tick/s）。 */
export const TICK_RATE = 60;

/** 每 tick 间隔时间（毫秒）。 */
export const TICK_MS = 1000 / TICK_RATE;

/** 游戏逻辑画布宽度（像素）。 */
export const CANVAS_WIDTH = 1280;

/** 游戏逻辑画布高度（像素）。 */
export const CANVAS_HEIGHT = 720;

// --- 物理参数 ---

/** 重力加速度（像素/帧²）。 */
export const GRAVITY = 0.6;

/** 最大下落速度（像素/帧）。 */
export const MAX_FALL_SPEED = 15;

/** 玩家水平移动速度（像素/帧）。 */
export const PLAYER_SPEED = 5;

/** 一段跳初速度。 */
export const JUMP_FORCE = -13;

/** 二段跳初速度。 */
export const DOUBLE_JUMP_FORCE = -11;

// --- 玩家尺寸 ---

/** 玩家碰撞盒宽度（像素）。 */
export const PLAYER_WIDTH = 32;

/** 玩家碰撞盒高度（像素）。 */
export const PLAYER_HEIGHT = 48;

// --- 攻击通用参数 ---

/** 近战攻击冷却帧数（连招间隔）。 */
export const ATTACK_COOLDOWN = 10;

/** 远程攻击冷却帧数（2 秒）。 */
export const RANGED_COOLDOWN = 120;

/** 连招重置时间帧数（超过此时间未继续连招则重置到第一招）。 */
export const COMBO_RESET_FRAMES = 40;

/** 受击硬直帧数。 */
export const HURT_FRAMES = 15;

/** 受击后无敌帧数。 */
export const INVINCIBLE_FRAMES = 30;

// --- 闪避参数 ---

/** 闪避动画帧数。 */
export const DODGE_FRAMES = 12;

/** 闪避位移距离（像素）。 */
export const DODGE_DISTANCE = 120;

/** 闪避无敌帧数。 */
export const DODGE_INVINCIBLE_FRAMES = 15;

/** 闪避冷却帧数。 */
export const DODGE_COOLDOWN = 60;

// --- 飞行物参数 ---

/** 飞行物最大存活帧数。 */
export const PROJECTILE_MAX_LIFETIME = 120;

// --- 游戏规则 ---

/** 玩家最大生命值。 */
export const MAX_HP = 100;

/** 总回合数（三局两胜）。 */
export const MAX_ROUNDS = 3;

/** 回合开始倒计时秒数。 */
export const COUNTDOWN_SECONDS = 3;

/** 回合结束后延迟帧数（用于展示结果）。 */
export const ROUND_END_DELAY = 120;

/** 玩家颜色列表，按加入顺序分配。 */
export const PLAYER_COLORS = ['#FF4444', '#4488FF', '#44CC44', '#FFAA00'];
