import { expect, test } from 'vitest'
import { GACHA } from '../../src/data/balance'
import { ITEMS, PULLED_ITEMS } from '../../src/data/items'
import { idleRate } from '../../src/core/economy'
import { openWelcome, pullGacha, type Pull } from '../../src/core/gacha'
import { metCompanions } from '../../src/core/friends'
import { newCompanion, newGame, type GameState } from '../../src/core/state'

const game = (over: Partial<GameState> = {}, seed = 1): GameState => ({ ...newGame(0, seed), gems: 1e9, ...over })
const pullMany = (n: number, s = game()) => {
  const pulls: Pull[] = []
  for (let i = 0; i < n; i++) {
    const r = pullGacha(s, 1)
    // 아이템이 끝없이 쌓이면 느려지므로 비워 가며 뽑는다
    s = { ...r.state, items: [] }
    pulls.push(...r.pulls)
  }
  return { state: s, pulls }
}

test('표시 확률과 실제가 1%p 이내로 같다', () => {
  const pulls = pullMany(100_000).pulls.filter((p) => !(p.type === 'companion' && p.guaranteed))
  const share = (keep: (p: Pull) => boolean, of = pulls) => of.filter(keep).length / of.length
  const near = (actual: number, expected: number) => expect(Math.abs(actual - expected)).toBeLessThan(0.01)
  near(share((p) => p.type === 'companion'), GACHA.rates.companion)
  near(share((p) => p.type === 'item'), GACHA.rates.item)
  near(share((p) => p.type === 'shards'), GACHA.rates.shards)
  near(share((p) => p.type === 'gold'), GACHA.rates.gold)
  const items = pulls.filter((p) => p.type === 'item')
  near(share((p) => p.type === 'item' && p.item.grade === 0, items), 0.75)
  near(share((p) => p.type === 'item' && p.item.grade === 1, items), 0.2)
  near(share((p) => p.type === 'item' && p.item.grade === 2, items), 0.05)
  // 미션 선물은 뽑기로 나오지 않는다
  expect(new Set(items.map((p) => p.type === 'item' && p.item.kind))).toEqual(new Set(PULLED_ITEMS))
  expect(PULLED_ITEMS).toHaveLength(13)
  expect(PULLED_ITEMS.filter((k) => ITEMS[k].slot === 'pad')).toEqual(['puffy-pad', 'cool-mat', 'pressure-mat'])
  const companions = pulls.filter((p) => p.type === 'companion')
  const met = metCompanions(0)
  for (const id of met) near(share((p) => p.type === 'companion' && p.id === id, companions), 1 / met.length)
  expect(GACHA.rates).toEqual({ companion: 0.15, item: 0.35, shards: 0.35, gold: 0.15 })
})

test('50번째는 항상 골라둔 동료다', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const { pulls, state } = pullMany(50, game({ pity: { count: 0, target: 'mole' } }, seed))
    expect(pulls.at(-1)).toMatchObject({ type: 'companion', id: 'mole', guaranteed: true })
    expect(pulls.slice(0, -1).some((p) => p.type === 'companion' && p.guaranteed)).toBe(false)
    expect(state.pity.count).toBe(0)
  }
})

test('10번씩 뽑아도 50번째에 확정이고, 10번 안에서 넘어가면 이어서 센다', () => {
  const { state, pulls } = pullGacha(game({ pity: { count: 45, target: 'worm' } }), 10)
  expect(pulls[4]).toMatchObject({ type: 'companion', id: 'worm', guaranteed: true })
  expect(state.pity.count).toBe(5)
})

test('도중에 다른 동료가 나와도 확정까지 센 횟수는 유지된다', () => {
  let found = 0
  for (let seed = 1; seed < 400; seed++) {
    const { state, pulls } = pullGacha(game({ pity: { count: 12, target: 'mole' } }, seed), 1)
    if (pulls[0]!.type === 'companion') found++
    expect(state.pity.count).toBe(13)
  }
  expect(found).toBeGreaterThan(0)
})

test('1번에 50개, 10번에 500개를 쓰고, 모자라면 아무것도 바뀌지 않는다', () => {
  expect(pullGacha(game({ gems: 50 }), 1).state.gems).toBe(0)
  expect(pullGacha(game({ gems: 520 }), 10)).toMatchObject({ state: { gems: 20 }, pulls: { length: 10 } })
  const poor = game({ gems: 49 })
  expect(pullGacha(poor, 1)).toEqual({ state: poor, pulls: [] })
  const nearly = game({ gems: 499 })
  expect(pullGacha(nearly, 10)).toEqual({ state: nearly, pulls: [] })
})

test('나온 것이 그대로 기록에 쌓인다', () => {
  const start = game({ bestStage: 5 })
  const { state, pulls } = pullGacha(start, 10)
  const sum = (type: Pull['type'], f: (p: any) => number) => pulls.filter((p) => p.type === type).reduce((n, p) => n + f(p), 0)
  expect(state.items.length - start.items.length).toBe(sum('item', () => 1))
  expect(state.gold).toBe(sum('gold', (p) => p.amount))
  expect(new Set(state.items.map((i) => i.uid)).size).toBe(state.items.length)
  const shards = Object.values(state.companions).reduce((n, c) => n + c.shards, 0)
  expect(shards).toBe(sum('shards', (p) => p.amount))
})

test('골드 묶음은 방치 몇 시간치, 조각은 가진 동료의 것 1~3개다', () => {
  const pulls = pullMany(2000, game({ bestStage: 5 })).pulls
  for (const p of pullMany(300, game({ bestStage: 5, companions: { owl: newCompanion() }, team: ['owl'] })).pulls.slice(0, 5)) {
    if (p.type === 'shards') expect(p.id).toBe('owl')
  }
  for (const p of pulls) {
    if (p.type === 'gold') expect(p.amount).toBe(Math.floor(idleRate(5) * 3600 * GACHA.goldHours))
    if (p.type === 'shards') expect([1, 2, 3]).toContain(p.amount)
  }
})

test('처음 나온 동료는 새 동료로, 이미 있으면 같은 동료로 쌓인다', () => {
  const fresh = pullGacha(game({ pity: { count: 49, target: 'mole' } }), 1)
  expect(fresh.pulls[0]).toMatchObject({ isNew: true })
  expect(fresh.state.companions.mole).toEqual(newCompanion())
  const again = pullGacha({ ...fresh.state, pity: { count: 49, target: 'mole' } }, 1)
  expect(again.pulls[0]).toMatchObject({ isNew: false })
  expect(again.state.companions.mole).toMatchObject({ level: 1, star: 1, copies: 1 })
})

test('팀에 빈자리가 있으면 새 동료가 바로 들어가고, 차 있으면 팀은 그대로다', () => {
  const pity = { count: 49, target: 'mole' as const }
  expect(pullGacha(game({ pity }), 1).state.team).toEqual(['owl', 'cat', 'mole'])
  const all = Object.fromEntries((['owl', 'cat', 'worm', 'chick'] as const).map((id) => [id, newCompanion()]))
  const full = game({ pity, companions: all, team: ['owl', 'cat', 'worm', 'chick'] })
  expect(pullGacha(full, 1).state.team).toEqual(full.team)
})

test('환영 택배에는 새 동료가 1명 이상 있고, 보석을 쓰지 않으며, 한 번만 열린다', () => {
  for (let seed = 0; seed < 200; seed++) {
    const { state, pulls } = openWelcome(newGame(0, seed))
    expect(pulls).toHaveLength(10)
    expect(pulls.some((p) => p.type === 'companion' && p.isNew)).toBe(true)
    expect(state.gems).toBe(0)
    expect(openWelcome(state)).toEqual({ state, pulls: [] })
  }
})
