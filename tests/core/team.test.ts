import { expect, test } from 'vitest'
import { reduce } from '../../src/core/game'
import { newCompanion, newGame, type GameState } from '../../src/core/state'
import { activeLinks } from '../../src/core/battle/links'
import { createRng } from '../../src/core/rng'
import { rollStage } from '../../src/core/stage'
import { companionAttack } from '../../src/core/stats'
import { averageMultiplier, bestTeam, matchup } from '../../src/core/team'
import { COMPANION_IDS, type CompanionId } from '../../src/core/types'
import { TEAM, UNIT } from '../../src/data/balance'
import { UNITS } from '../../src/data/companions'
import { makePlan } from '../helpers'

const owning = (levels: Partial<Record<CompanionId, number>>): GameState => ({
  ...newGame(0, 1),
  companions: Object.fromEntries(Object.entries(levels).map(([id, level]) => [id, { ...newCompanion(), level }])),
})
const everyone = (level: number) => owning({ chick: level, sparrow: level, cat: level, owl: level, worm: level, mole: level })
const versus = (...elements: ('water' | 'fire' | 'wood' | 'earth' | 'electric')[]) =>
  makePlan({ elements, midBoss: { kind: 'dust', element: elements[0]! } })

test('물 적이면 전기는 유리, 불은 불리, 나무는 보통이다', () => {
  expect(matchup('electric', versus('water'))).toBe('good')
  expect(matchup('fire', versus('water'))).toBe('bad')
  expect(matchup('wood', versus('water'))).toBe('even')
})

test('같은 레벨이면 유리한 속성의 동료가 팀에 든다', () => {
  expect(bestTeam(everyone(10), versus('water', 'electric'))).toEqual(expect.arrayContaining(['cat', 'mole']))
  expect(bestTeam(everyone(10), versus('wood', 'fire'))).toEqual(expect.arrayContaining(['chick', 'owl']))
  expect(bestTeam(everyone(10), versus('water', 'electric'))).toHaveLength(4)
})

test('레벨 차이가 크면 상성보다 레벨을 본다', () => {
  const s = owning({ chick: 30, sparrow: 30, owl: 30, worm: 30, cat: 1 })
  expect(bestTeam(s, versus('water'))).not.toContain('cat')
})

test('힘이 비슷하면 링크가 많은 팀을 고른다', () => {
  const all = versus('water', 'fire', 'wood', 'earth', 'electric')
  const neutral = { ...all, midBoss: { ...all.midBoss, element: 'wood' as const } }
  expect(bestTeam(everyone(14), neutral).toSorted()).toEqual(['cat', 'chick', 'mole', 'owl'])
  // 이어진 4명이라 링크가 3개다
  expect(bestTeam(everyone(15), neutral).toSorted()).toEqual(['cat', 'mole', 'owl', 'worm'])
})

test('동료가 2명뿐이면 2명 팀이다', () => {
  expect(bestTeam(owning({ cat: 1, owl: 9 }), versus('water')).toSorted()).toEqual(['cat', 'owl'])
})

test('팀은 가진 동료로 4명까지만 바꿀 수 있다', () => {
  const s = everyone(1)
  const set = (team: string[]) => reduce(s, { type: 'set-team', team: team as CompanionId[] }).team
  expect(set(['mole', 'cat'])).toEqual(['mole', 'cat'])
  expect(set(['mole', 'mole', 'cat', 'owl', 'worm', 'chick'])).toEqual(['mole', 'cat', 'owl', 'worm'])
  expect(reduce(owning({ cat: 1 }), { type: 'set-team', team: ['owl', 'cat'] }).team).toEqual(['cat'])
})

/** 모든 팀을 하나씩 처음부터 견주는 느린 방법 */
function slowBest(s: GameState, plan: ReturnType<typeof rollStage>): CompanionId[] {
  const all = Object.keys(s.companions) as CompanionId[]
  const teamsOf = (list: CompanionId[], size: number): CompanionId[][] => {
    if (list.length <= size) return [list]
    if (size === 0) return [[]]
    return [...teamsOf(list.slice(1), size - 1).map((t) => [list[0]!, ...t]), ...teamsOf(list.slice(1), size)]
  }
  const score = (team: CompanionId[]) => team.reduce((sum, id) => {
    const { level, star } = s.companions[id]!
    return sum + companionAttack(id, level, star) * (UNIT[id].attacksPerSec + TEAM.skillsPerSec) * averageMultiplier(UNITS[id].element, plan)
  }, 0) * (1 + TEAM.perLink * activeLinks(team.map((id) => ({ id, level: s.companions[id]!.level }))).length)
  return teamsOf(all, TEAM.size).reduce((best, team) => (score(team) > score(best) ? team : best))
}

test('동료가 몇이든 모든 팀을 하나씩 견준 것과 같은 팀을 고른다', () => {
  const rng = createRng(7)
  for (let n = 0; n < 120; n++) {
    const count = 1 + Math.floor(rng.next() * COMPANION_IDS.length)
    const left = [...COMPANION_IDS]
    const s = owning({})
    for (let i = 0; i < count; i++) {
      const [id] = left.splice(Math.floor(rng.next() * left.length), 1)
      s.companions[id!] = { ...newCompanion(), level: 10 + Math.floor(rng.next() * 12), star: 1 + Math.floor(rng.next() * 5) }
    }
    s.team = []
    const plan = rollStage(1 + Math.floor(rng.next() * 60), rng)
    expect(bestTeam(s, plan)).toEqual(slowBest(s, plan))
  }
})

test('15명이어도 5밀리초 안에 고른다', () => {
  const s = owning(Object.fromEntries(COMPANION_IDS.map((id, i) => [id, 20 + (i % 4)])))
  const times = Array.from({ length: 15 }, (_, i) => {
    const plan = rollStage(i + 1, createRng(i))
    const from = performance.now()
    bestTeam(s, plan)
    return performance.now() - from
  })
  // 폰은 여기보다 몇 배 느리다. 하나씩 처음부터 견주면 3밀리초쯤 걸린다
  expect(times.sort((a, b) => a - b)[7]).toBeLessThan(1.5)
})
