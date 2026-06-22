/**
 * @fileoverview 角色职业定义，每种职业的近战连招/远程攻击参数和闪避距离。
 */

import { CharacterType } from './types';

/** 近战攻击参数（连招单步）。 */
export interface MeleeAttackDef {
  damage: number;
  knockback: number;
  range: number;
  frames: number;
  hitFrame: number;
}

/** 远程攻击参数。 */
export interface RangedAttackDef {
  damage: number;
  knockback: number;
  projectileSpeed: number;
  projectileSize: number;
  frames: number;
  fireFrame: number;
}

/** 角色完整定义。 */
export interface CharacterDef {
  type: CharacterType;
  name: string;
  weapon: string;
  meleeCombo: [MeleeAttackDef, MeleeAttackDef, MeleeAttackDef, MeleeAttackDef];
  rangedAttack: RangedAttackDef;
  dodgeDistance: number;
}

/** 所有角色定义映射。 */
export const CHARACTERS: Record<CharacterType, CharacterDef> = {
  [CharacterType.SWORDSMAN]: {
    type: CharacterType.SWORDSMAN,
    name: '剑客',
    weapon: '剑',
    meleeCombo: [
      { damage: 12, knockback: 4, range: 60, frames: 12, hitFrame: 7 },
      { damage: 14, knockback: 6, range: 60, frames: 14, hitFrame: 8 },
      { damage: 16, knockback: 5, range: 65, frames: 14, hitFrame: 9 },
      { damage: 25, knockback: 14, range: 70, frames: 20, hitFrame: 12 },
    ],
    rangedAttack: {
      damage: 15,
      knockback: 8,
      projectileSpeed: 10,
      projectileSize: 10,
      frames: 20,
      fireFrame: 12,
    },
    dodgeDistance: 110,
  },
  [CharacterType.ASSASSIN]: {
    type: CharacterType.ASSASSIN,
    name: '刺客',
    weapon: '匕首',
    meleeCombo: [
      { damage: 8, knockback: 3, range: 40, frames: 8, hitFrame: 5 },
      { damage: 10, knockback: 4, range: 42, frames: 9, hitFrame: 5 },
      { damage: 12, knockback: 5, range: 45, frames: 10, hitFrame: 6 },
      { damage: 20, knockback: 12, range: 50, frames: 16, hitFrame: 10 },
    ],
    rangedAttack: {
      damage: 14,
      knockback: 6,
      projectileSpeed: 12,
      projectileSize: 6,
      frames: 15,
      fireFrame: 8,
    },
    dodgeDistance: 140,
  },
  [CharacterType.MAGE]: {
    type: CharacterType.MAGE,
    name: '法师',
    weapon: '法杖',
    meleeCombo: [
      { damage: 7, knockback: 3, range: 50, frames: 14, hitFrame: 8 },
      { damage: 9, knockback: 6, range: 55, frames: 16, hitFrame: 9 },
      { damage: 11, knockback: 5, range: 60, frames: 16, hitFrame: 10 },
      { damage: 18, knockback: 10, range: 65, frames: 22, hitFrame: 14 },
    ],
    rangedAttack: {
      damage: 25,
      knockback: 10,
      projectileSpeed: 9,
      projectileSize: 16,
      frames: 22,
      fireFrame: 14,
    },
    dodgeDistance: 130,
  },
  [CharacterType.ARCHER]: {
    type: CharacterType.ARCHER,
    name: '弓箭手',
    weapon: '弓',
    meleeCombo: [
      { damage: 7, knockback: 3, range: 40, frames: 10, hitFrame: 6 },
      { damage: 9, knockback: 4, range: 42, frames: 12, hitFrame: 7 },
      { damage: 10, knockback: 8, range: 45, frames: 14, hitFrame: 8 },
      { damage: 16, knockback: 12, range: 50, frames: 18, hitFrame: 11 },
    ],
    rangedAttack: {
      damage: 16,
      knockback: 7,
      projectileSpeed: 15,
      projectileSize: 5,
      frames: 18,
      fireFrame: 10,
    },
    dodgeDistance: 125,
  },
};
