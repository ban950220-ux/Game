import { describe, expect, test } from 'vitest'
import { damageEnemy } from '../../../src/core/battle/combat'
import type { BossId, StagePlan } from '../../../src/core/battle/types'
import { spawnEnemy } from '../../../src/core/battle/waves'
import { BOSS_ACT, GUARD } from '../../../src/data/balance'
import { BOSSES } from '../../../src/data/enemies'
import { emptyField, makeInput, makePlan, playToEnd, run } from '../../helpers'

const bossField = (id: BossId) => {
  const b = emptyField()
  return { b, boss: spawnEnemy(b, { kind: 'blanket', element: 'fire', role: 'mainBoss', boss: id, y: 100 }) }
}
const bossPlan = (id: BossId): StagePlan => makePlan({ stage: 5, mainBoss: { id, element: 'fire' } })

test("'5분만 더'는 정확히 한 번 다시 일어난다", () => {
  const { b, boss } = bossField('five-more-minutes')
  boss.hp = 0
  const first = run(b, 0.04)
  expect(first.some((e) => e.type === 'revive')).toBe(true)
  expect(first.some((e) => e.type === 'kill')).toBe(false)
  expect(boss.hp).toBeCloseTo(boss.maxHp * 0.5, -1)
  boss.hp = 0
  const second = run(b, 0.04)
  expect(second.some((e) => e.type === 'revive')).toBe(false)
  expect(second.filter((e) => e.type === 'kill')).toHaveLength(1)
  expect(b.enemies).toHaveLength(0)
})

test("'이불 대왕'은 쓰러지면 다시 일어나지 않는다", () => {
  const { b, boss } = bossField('warm-blanket-king')
  boss.hp = 0
  run(b, 0.04)
  expect(b.enemies).toHaveLength(0)
})

test("'이불 대왕'은 6초마다 자기 속성의 먼지 뭉치 3마리를 부른다", () => {
  const { b } = bossField('warm-blanket-king')
  run(b, 18.1)
  const dust = b.enemies.filter((e) => e.kind === 'dust')
  expect(dust).toHaveLength(9)
  expect(dust.every((e) => e.element === 'fire' && e.role === 'normal')).toBe(true)
})

test("'5분만 더'는 먼지 뭉치를 부르지 않는다", () => {
  const { b } = bossField('five-more-minutes')
  run(b, 18.1)
  expect(b.enemies).toHaveLength(1)
})

test('메인 보스는 10웨이브에 한 번 나오고, 그 판의 중간 보스보다 강하다', () => {
  const { battle, events } = playToEnd(makeInput({ plan: bossPlan('five-more-minutes'), attack: 60, wallHp: 1e6 }))
  expect(battle.status).toBe('won')
  const spawns = events.filter((e) => e.type === 'spawn')
  expect(spawns.filter((e) => e.role === 'mainBoss')).toMatchObject([{ wave: 10, element: 'fire', boss: 'five-more-minutes' }])
  const b = emptyField()
  const mid = spawnEnemy(b, { kind: 'blanket', element: 'fire', role: 'midBoss' })
  const main = spawnEnemy(b, { kind: 'blanket', element: 'fire', role: 'mainBoss', boss: 'five-more-minutes' })
  expect(main.maxHp).toBeGreaterThan(mid.maxHp)
  expect(main.radius).toBeGreaterThan(mid.radius)
})

describe("'이따 할게'", () => {
  const { at, plates } = BOSS_ACT.later
  const spilled = (ratios: number[]) => {
    const { b, boss } = bossField('do-it-later')
    let acts = 0
    for (const ratio of ratios) {
      boss.hp = boss.maxHp * ratio
      acts += run(b, 0.1).filter((e) => e.type === 'boss-act').length
    }
    return { plates: b.enemies.filter((e) => e.kind === 'plate' && e.element === 'fire').length, acts }
  }

  test('체력이 1/4씩 줄 때마다 접시를 쏟는다', () => {
    expect(at).toEqual([0.75, 0.5, 0.25])
    expect(spilled([1, 0.76])).toEqual({ plates: 0, acts: 0 })
    expect(spilled([0.74])).toEqual({ plates, acts: 1 })
    expect(spilled([0.74, 0.6])).toEqual({ plates, acts: 1 })
    expect(spilled([0.74, 0.5, 0.2, 0.1])).toEqual({ plates: plates * 3, acts: 3 })
  })

  test('한 방에 두 선을 지나면 두 번 몫을 한꺼번에 쏟는다', () => {
    expect(spilled([0.4])).toEqual({ plates: plates * 2, acts: 1 })
  })
})

describe("'심야 배달 대왕'", () => {
  const { every, warn, dash, pace } = BOSS_ACT.rider
  const calm = every - warn - dash
  const moved = (b: ReturnType<typeof bossField>['b'], seconds: number) => {
    const from = b.enemies[0]!.y
    const events = run(b, seconds)
    return { distance: b.enemies[0]!.y - from, acts: events.filter((e) => e.type === 'boss-act').length }
  }

  test('부릉거리며 멈췄다가 확 달려든다', () => {
    const { b, boss } = bossField('night-rider')
    boss.y = 0
    expect(moved(b, calm - 0.1)).toEqual({ distance: expect.closeTo(boss.speed * (calm - 0.1), 0), acts: 0 })
    const still = moved(b, warn + 0.1)
    expect(still.acts).toBe(1)
    expect(still.distance).toBeLessThan(boss.speed * 0.2)
    expect(moved(b, dash).distance).toBeGreaterThan(boss.speed * pace * (dash - 0.1))
    expect(moved(b, calm - 0.1).distance).toBeCloseTo(boss.speed * (calm - 0.1), 0)
  })

  test('얼리면 달려들지 못한다', () => {
    const { b, boss } = bossField('night-rider')
    run(b, calm + warn)
    boss.statuses = [{ kind: 'freeze', until: b.time + dash, value: 0, unit: 'owl', element: 'water', nextTick: 0 }]
    expect(moved(b, dash - 0.1).distance).toBe(0)
  })

  test('방어선에 닿은 뒤에는 달려드는 시늉을 하지 않는다', () => {
    const { b, boss } = bossField('night-rider')
    boss.y = 352
    expect(moved(b, every * 2).acts).toBe(0)
  })
})

describe("'한 편만 더'", () => {
  const { every, heal, max } = BOSS_ACT.episode

  test('되감기로 체력을 조금 되찾고, 세 번이면 끝이다', () => {
    const { b, boss } = bossField('one-more-episode')
    boss.hp = boss.maxHp * 0.3
    const acts = run(b, every - 0.1).filter((e) => e.type === 'boss-act')
    expect(acts).toHaveLength(0)
    run(b, 0.2)
    expect(boss.hp / boss.maxHp).toBeCloseTo(0.3 + heal)
    run(b, every * 6)
    expect(max).toBe(3)
    expect(boss.hp / boss.maxHp).toBeCloseTo(0.3 + heal * max)
  })

  test('다치지 않았으면 되감기를 아껴 둔다', () => {
    const { b, boss } = bossField('one-more-episode')
    run(b, every * 5)
    expect(boss.hp).toBe(boss.maxHp)
    boss.hp = boss.maxHp * 0.5
    run(b, every)
    expect(boss.hp / boss.maxHp).toBeCloseTo(0.5 + heal)
  })
})

test("'푹신한 소파 대왕'은 쿠션을 내렸다 세웠다 하고, 세운 동안 절반만 아파한다", () => {
  const { down, up } = BOSS_ACT.sofa
  const { b, boss } = bossField('cozy-sofa')
  const hurt = () => {
    const before = boss.hp
    damageEnemy(b, boss, 10, { unit: 'dog', element: null, crit: false }, [])
    return before - boss.hp
  }
  run(b, down - 0.1)
  expect(hurt()).toBeCloseTo(10)
  expect(run(b, 0.2).filter((e) => e.type === 'boss-act')).toHaveLength(1)
  expect(hurt()).toBeCloseTo(10 * GUARD)
  run(b, up)
  expect(hurt()).toBeCloseTo(10)
  run(b, down)
  expect(hurt()).toBeCloseTo(10 * GUARD)
})

test('어떤 보스가 나와도 끝이 나고, 같은 시드면 똑같이 흘러간다', () => {
  for (const id of Object.keys(BOSSES) as BossId[]) {
    const play = () => playToEnd(makeInput({ plan: bossPlan(id), attack: 60, wallHp: 1e6 }))
    const { battle, events } = play()
    expect(battle.status, id).toBe('won')
    expect(play().events, id).toEqual(events)
  }
})
