import { DOG, STAR, UNIT } from '../data/balance'
import type { DogStat } from './state'
import type { CompanionId } from './types'

/** 그 레벨에서의 강아지 능력치. attack과 wall은 배로, speed와 crit은 조금씩 더해서 오른다. */
export function dogStat(stat: DogStat, level: number): number {
  if (stat === 'attack' || stat === 'wall') return DOG[stat].base * DOG[stat].perLevel ** (level - 1)
  const { base, perLevel, max } = DOG[stat]
  return Math.min(max, base + perLevel * (level - 1))
}

export function companionAttack(id: CompanionId, level: number, star: number): number {
  return UNIT[id].attack * UNIT.perLevel ** (level - 1) * (1 + STAR.perStar * (star - 1))
}

export type UpgradeTarget = { kind: 'dog'; stat: DogStat } | { kind: 'companion'; id: CompanionId }

/** 더 올려도 능력치가 오르지 않는 레벨인지 */
export function isMaxLevel(target: UpgradeTarget, level: number): boolean {
  if (target.kind !== 'dog' || target.stat === 'attack' || target.stat === 'wall') return false
  return dogStat(target.stat, level) >= DOG[target.stat].max
}
