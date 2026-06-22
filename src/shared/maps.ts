/**
 * @fileoverview 游戏地图定义，包含 3 张地图的平台布局、出生点和死亡边界。
 */

import { GameMap } from './types';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from './constants';

/** 所有可用的游戏地图，每局轮换使用。 */
export const MAPS: GameMap[] = [
  {
    name: 'Classic Arena',
    platforms: [
      { x: 200, y: 550, width: 880, height: 30 },
      { x: 350, y: 400, width: 200, height: 20 },
      { x: 730, y: 400, width: 200, height: 20 },
      { x: 520, y: 280, width: 240, height: 20 },
    ],
    spawnPoints: [
      { x: 350, y: 500 },
      { x: 930, y: 500 },
      { x: 450, y: 350 },
      { x: 830, y: 350 },
    ],
    deathBoundary: { top: -200, bottom: CANVAS_HEIGHT + 100, left: -100, right: CANVAS_WIDTH + 100 },
  },
  {
    name: 'Sky Towers',
    platforms: [
      { x: 100, y: 600, width: 250, height: 25 },
      { x: 930, y: 600, width: 250, height: 25 },
      { x: 450, y: 500, width: 380, height: 20 },
      { x: 200, y: 380, width: 200, height: 20 },
      { x: 880, y: 380, width: 200, height: 20 },
      { x: 540, y: 260, width: 200, height: 20 },
      { x: 350, y: 150, width: 580, height: 20 },
    ],
    spawnPoints: [
      { x: 225, y: 550 },
      { x: 1055, y: 550 },
      { x: 540, y: 450 },
      { x: 740, y: 450 },
    ],
    deathBoundary: { top: -300, bottom: CANVAS_HEIGHT + 100, left: -150, right: CANVAS_WIDTH + 150 },
  },
  {
    name: 'Moving Madness',
    platforms: [
      { x: 200, y: 580, width: 300, height: 25 },
      { x: 780, y: 580, width: 300, height: 25 },
      { x: 540, y: 450, width: 200, height: 20, moving: { axis: 'x', range: 150, speed: 1.5 } },
      { x: 300, y: 320, width: 180, height: 20, moving: { axis: 'y', range: 60, speed: 1 } },
      { x: 800, y: 320, width: 180, height: 20, moving: { axis: 'y', range: 60, speed: 1.2 } },
      { x: 540, y: 180, width: 200, height: 20 },
    ],
    spawnPoints: [
      { x: 350, y: 530 },
      { x: 930, y: 530 },
      { x: 390, y: 270 },
      { x: 890, y: 270 },
    ],
    deathBoundary: { top: -200, bottom: CANVAS_HEIGHT + 100, left: -100, right: CANVAS_WIDTH + 100 },
  },
];
