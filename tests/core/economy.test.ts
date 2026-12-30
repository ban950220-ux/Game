import { expect, test } from 'vitest'
import { idleGold, idleRate, stageReward, upgrade, upgradeAll, upgradeCost, type UpgradeTarget } from '../../src/core/economy'
import { COST, IDLE, REWARD, WAVE } from '../../src/data/balance'
import { dogStat, isMaxLevel } from '../../src/core/stats'
import { newGame, type GameState } from '../../src/core/state'

const H = 3_600_000
const state = (over: Partial<GameState> = {}): GameState => ({ ...newGame(0, 1), ...over })
const idle = (o: Partial<Parameters<typeof idleGold>[0]>) =>
  idleGold({ bestStage: 5, from: 0, to: 8 * H, bonusUntil: 0, bonus: 0, ...o })
const ATTACK: UpgradeTarget = { kind: 'dog', stat: 'attack' }

test('방치 골드는 지난 시간만큼 쌓인다', () => {
  expect(idle({})).toBe(Math.floor(idleRate(5) * 28800))
})

test('방치 골드는 24시간까지만 쌓인다', () => {
  expect(idle({ to: 72 * H })).toBe(idle({ to: 24 * H }))
})

test('시계가 뒤로 가면 0이다', () => {
  expect(idle({ from: 10 * H, to: 2 * H })).toBe(0)
})

test('청소 효과는 끝나는 시각까지만 붙는다', () => {
  expect(idle({ to: 2 * H, bonusUntil: 1 * H, bonus: 0.2 })).toBe(Math.floor(idleRate(5) * 3600 * 2.2))
  expect(idle({ to: 2 * H, bonusUntil: 9 * H, bonus: 0.2 })).toBe(Math.floor(idleRate(5) * 3600 * 2.4))
})

test('장비 효과는 끝나는 시각과 상관없이 항상 붙는다', () => {
  expect(idle({ to: 2 * H, always: 0.1 })).toBe(Math.floor(idleRate(5) * 7200 * 1.1))
})

test('스테이지가 오르면 방치 수입이 는다', () => {
  expect(idleRate(6) / idleRate(5)).toBeCloseTo(IDLE.perStage)
})

test('이기면 방치 몇 분치, 지면 도달한 웨이브만큼 받는다', () => {
  const full = idleRate(4) * REWARD.winMinutes * 60
  expect(stageReward(4, 10, true)).toBe(Math.floor(full))
  expect(stageReward(4, 5, false)).toBe(Math.floor((full * REWARD.lossShare * 5) / WAVE.count))
  expect(stageReward(4, 10, false)).toBeLessThan(stageReward(4, 10, true))
})

test('강화 비용은 레벨마다 오르고, 공격 속도와 치명타는 1.5배 비싸다', () => {
  for (let level = 1; level < 300; level++) expect(upgradeCost(ATTACK, level + 1)).toBeGreaterThan(upgradeCost(ATTACK, level))
  expect(upgradeCost({ kind: 'dog', stat: 'speed' }, 30) / upgradeCost(ATTACK, 30)).toBeCloseTo(1.5)
  expect(upgradeCost({ kind: 'companion', id: 'cat' }, 30)).toBe(upgradeCost(ATTACK, 30))
})

test('초반 레벨은 할인하고, 제값이 된 뒤에는 일정한 비율로 오른다', () => {
  const ratio = (level: number) => upgradeCost(ATTACK, level + 1) / upgradeCost(ATTACK, level)
  expect(ratio(2)).toBeGreaterThan(ratio(COST.fullPriceAt))
  expect(ratio(COST.fullPriceAt + 5)).toBeCloseTo(COST.growth, 3)
  expect(ratio(COST.steadyFrom + 5)).toBeCloseTo(COST.steadyGrowth, 3)
})

test('강화하면 골드가 줄고 레벨이 오른다', () => {
  const s = upgrade(state({ gold: upgradeCost(ATTACK, 1) + 5 }), ATTACK)
  expect(s.gold).toBe(5)
  expect(s.dog.attack).toBe(2)
  expect(dogStat('attack', 2)).toBeCloseTo(dogStat('attack', 1) * 1.1)
})

test('골드가 모자라거나 없는 동료면 아무것도 바뀌지 않는다', () => {
  const poor = state({ gold: upgradeCost(ATTACK, 1) - 1 })
  expect(upgrade(poor, ATTACK)).toBe(poor)
  const rich = state({ gold: 1e6 })
  expect(upgrade(rich, { kind: 'companion', id: 'mole' })).toBe(rich)
})

test('공격 속도와 치명타는 최대치에서 멈춘다', () => {
  const s = state({ gold: 1e12, dog: { attack: 1, speed: 999, crit: 999, wall: 1 } })
  expect(isMaxLevel({ kind: 'dog', stat: 'speed' }, 999)).toBe(true)
  expect(upgrade(s, { kind: 'dog', stat: 'speed' })).toBe(s)
  expect(dogStat('speed', 999)).toBe(dogStat('speed', 500))
  expect(dogStat('crit', 999)).toBeLessThanOrEqual(1)
})

test('모두 강화는 골드를 넘겨 쓰지 않고, 더 살 수 있는 것이 없을 때 멈춘다', () => {
  const s = upgradeAll(state({ gold: 500 }))
  expect(s.gold).toBeGreaterThanOrEqual(0)
  const cheapest = Math.min(
    ...(['attack', 'speed', 'crit', 'wall'] as const).map((stat) => upgradeCost({ kind: 'dog', stat }, s.dog[stat])),
    ...s.team.map((id) => upgradeCost({ kind: 'companion', id }, s.companions[id]!.level)),
  )
  expect(s.gold).toBeLessThan(cheapest)
})

test('모두 강화는 싼 것부터 골고루 올리고, 쉬는 동료는 올리지 않는다', () => {
  const base = state({ gold: 500_000, team: ['cat'] })
  const s = upgradeAll(base)
  expect(Math.abs(s.dog.attack - s.companions.cat!.level)).toBeLessThanOrEqual(1)
  expect(s.dog.attack).toBeGreaterThan(s.dog.speed)
  expect(s.companions.owl!.level).toBe(1)
})
