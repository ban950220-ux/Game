import { COST, IDLE, REWARD, WAVE } from '../data/balance'
import { equipBonus } from './items'
import { isMaxLevel, type UpgradeTarget } from './stats'
import type { DogStat, GameState } from './state'

export type { UpgradeTarget }

const HOUR = 3_600_000

/** 초당 방치 골드 */
export const idleRate = (bestStage: number) => IDLE.base * IDLE.perStage ** bestStage

export interface IdleSpan {
  bestStage: number
  /** 밀리초 */
  from: number
  to: number
  /** 이 시각까지만 bonus가 붙는다 */
  bonusUntil: number
  bonus: number
  /** 언제나 붙는 보너스 (장비) */
  always?: number
}

/** 내림하지 않은 방치 골드. 켜져 있는 동안 조금씩 더할 때 쓴다. */
export function idleAmount({ bestStage, from, to, bonusUntil, bonus, always = 0 }: IdleSpan): number {
  const end = Math.min(to, from + IDLE.maxHours * HOUR)
  if (end <= from) return 0
  const boosted = Math.max(0, Math.min(end, bonusUntil) - from)
  return (idleRate(bestStage) * ((end - from) * (1 + always) + boosted * bonus)) / 1000
}

export const idleGold = (span: IdleSpan) => Math.floor(idleAmount(span) + 1e-6)

/** 지금 스테이지에서 방치로 그 시간 동안 버는 골드 */
export const goldForHours = (s: GameState, hours: number) => 
  Math.floor(idleRate(s.bestStage) * (1 + equipBonus(s).idle) * hours * 3600)

/** 보석으로 방치 수입을 바로 받는다. */
export function buyIdle(s: GameState): GameState {
  if (s.gems < IDLE.buyGems) return s
  return { ...s, gems: s.gems - IDLE.buyGems, gold: s.gold + goldForHours(s, IDLE.buyHours) }
}

export function stageReward(stage: number, waveReached: number, won: boolean): number {
  const full = idleRate(stage) * REWARD.winMinutes * 60
  return Math.floor(won ? full : (full * REWARD.lossShare * waveReached) / WAVE.count)
}

export function upgradeCost(target: UpgradeTarget, level: number): number {
  const rate = target.kind === 'dog' && (target.stat === 'speed' || target.stat === 'crit') ? COST[target.stat] : 1
  const early = Math.min(level, COST.steadyFrom) - 1
  const steady = Math.max(0, level - COST.steadyFrom)
  const discount = Math.min(1, level / COST.fullPriceAt) ** 2
  return Math.round(COST.base * COST.growth ** early * COST.steadyGrowth ** steady * rate * discount)
}

export function levelOf(s: GameState, target: UpgradeTarget): number | null {
  return target.kind === 'dog' ? s.dog[target.stat] : (s.companions[target.id]?.level ?? null)
}

/** 한 단계 올린다. 살 수 없으면 받은 상태를 그대로 돌려준다. */
export function upgrade(s: GameState, target: UpgradeTarget): GameState {
  const level = levelOf(s, target)
  if (level === null || isMaxLevel(target, level)) return s
  const cost = upgradeCost(target, level)
  if (s.gold < cost) return s
  const gold = s.gold - cost
  if (target.kind === 'dog') return { ...s, gold, dog: { ...s.dog, [target.stat]: level + 1 } }
  const companion = { ...s.companions[target.id]!, level: level + 1 }
  return { ...s, gold, companions: { ...s.companions, [target.id]: companion } }
}

/** 강아지와 출전 동료 중 가장 싼 것부터 살 수 있는 만큼 올린다. */
export function upgradeAll(s: GameState): GameState {
  const targets: UpgradeTarget[] = [
    ...(Object.keys(s.dog) as DogStat[]).map((stat) => ({ kind: 'dog' as const, stat })),
    ...s.team.map((id) => ({ kind: 'companion' as const, id })),
  ]
  while (true) {
    let best: UpgradeTarget | null = null
    let bestCost = Infinity
    for (const target of targets) {
      const level = levelOf(s, target)
      if (level === null || isMaxLevel(target, level)) continue
      const cost = upgradeCost(target, level)
      if (cost < bestCost) [best, bestCost] = [target, cost]
    }
    if (!best || bestCost > s.gold) return s
    s = upgrade(s, best)
  }
}
