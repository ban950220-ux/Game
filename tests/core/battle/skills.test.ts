import { expect, test } from 'vitest'
import { gainSkill } from '../../../src/core/battle/skills'
import type { Battle, BattleEvent, Enemy } from '../../../src/core/battle/types'
import { spawnEnemy } from '../../../src/core/battle/waves'
import { FIELD, SKILL } from '../../../src/data/balance'
import { SKILLS } from '../../../src/data/companions'
import { emptyField, makeUnit, run } from '../../helpers'

/** 기본 공격은 하지 않고 스킬만 쓰는 동료 한 명이 있는 전장. */
function withSkill(id: string, ranks = 1, attack = 1): Battle {
  const { owner } = SKILLS[id]!
  const b = emptyField({ units: [makeUnit(owner, { attack, attacksPerSec: 0 })], wallHp: 1000 })
  for (let i = 0; i < ranks; i++) gainSkill(b, id)
  return b
}
/** 상성이 끼어들지 않도록 스킬 주인과 같은 속성의 튼튼한 적. */
function put(b: Battle, x: number, y: number, hp = 1e6): Enemy {
  const e = spawnEnemy(b, { kind: 'blanket', element: b.units[0]!.element ?? 'fire', x, y })
  e.hp = e.maxHp = e.baseHp = hp
  return e
}
const hits = (events: BattleEvent[]) => events.filter((e) => e.type === 'hit')
const hitIds = (events: BattleEvent[]) => new Set(hits(events).map((e) => e.enemyId))

test('single: 방어선에 가장 가까운 적 하나만 맞힌다', () => {
  const b = withSkill('cat-1')
  put(b, 100, 100)
  const near = put(b, 300, 200)
  expect(hitIds(run(b, 0.5))).toEqual(new Set([near.id]))
})

test('line: 한 줄 위의 적을 모두 맞히고 옆은 맞히지 않는다', () => {
  const b = withSkill('worm-10')
  const { x } = b.units[0]!
  const onLine = [put(b, x, 250), put(b, x, 150), put(b, x, 60)]
  put(b, x + 150, 100)
  expect(hitIds(run(b, 0.5))).toEqual(new Set(onLine.map((e) => e.id)))
})

test('area: 가장 많이 모인 곳을 맞히고 먼 적은 맞히지 않는다', () => {
  const b = withSkill('chick-10')
  put(b, 60, 300)
  const crowd = [put(b, 300, 100), put(b, 320, 110), put(b, 310, 90)]
  expect(hitIds(run(b, 0.5))).toEqual(new Set(crowd.map((e) => e.id)))
})

test('all: 들어온 적을 모두 맞히고, 아직 덜 들어온 적은 빼놓는다', () => {
  const b = withSkill('mole-40')
  const seen = [put(b, 60, 50), put(b, 200, 200), put(b, 360, 340)]
  put(b, 100, 30)
  expect(hitIds(run(b, 0.2))).toEqual(new Set(seen.map((e) => e.id)))
})

test('strongest: 체력이 가장 많은 적을 맞힌다', () => {
  const b = withSkill('mole-10')
  put(b, 100, 300, 1000)
  const big = put(b, 300, 50, 5000)
  put(b, 200, 200, 2000)
  expect(hitIds(run(b, 0.5))).toEqual(new Set([big.id]))
})

test('multi: 서로 다른 적 셋을 맞힌다', () => {
  const b = withSkill('sparrow-10')
  for (const x of [60, 130, 200, 270, 340]) put(b, x, 200)
  expect(hitIds(run(b, 0.5)).size).toBe(3)
})

test('연타: 같은 적을 짧은 간격으로 여러 번 때린다', () => {
  const b = withSkill('sparrow-1')
  put(b, 200, 200)
  const first = hits(run(b, 0.05)).length
  expect(first).toBe(1)
  expect(hits(run(b, 1)).length).toBeGreaterThanOrEqual(3)
})

test('zone: 바닥에 남아 지나가는 적을 계속 때리다가 사라진다', () => {
  const b = withSkill('worm-25')
  put(b, 200, 200)
  run(b, 0.1)
  expect(b.zones).toHaveLength(1)
  expect(hits(run(b, 2)).length).toBeGreaterThanOrEqual(3)
  b.skills = []
  run(b, 10)
  expect(b.zones).toHaveLength(0)
})

test('shield: 보호막이 방어선 체력보다 먼저 깎인다', () => {
  const b = withSkill('mole-25')
  put(b, 200, 340)
  run(b, 0.1)
  const shield = b.shield
  expect(shield).toBeGreaterThan(0)
  b.skills = []
  const events = run(b, 3)
  expect(events.some((e) => e.type === 'wall-hit')).toBe(true)
  expect(b.wallHp).toBe(1000)
  expect(b.shield).toBeLessThan(shield)
})

test('총알 추가: 한 번에 두 발을 서로 다른 적에게 쏜다', () => {
  const b = emptyField({ units: [makeUnit('dog', { attack: 1 })] })
  gainSkill(b, 'dog-1')
  const two = [put(b, 80, 200), put(b, 340, 200)]
  run(b, 0.04)
  expect(b.shots).toHaveLength(2)
  expect(hitIds(run(b, 0.9))).toEqual(new Set(two.map((e) => e.id)))
})

test('관통탄: 앞의 적을 뚫고 뒤의 적까지 맞힌다', () => {
  const behind = (pierce: boolean) => {
    const b = emptyField({ units: [makeUnit('dog', { attack: 1, attacksPerSec: 0.5 })] })
    if (pierce) gainSkill(b, 'dog-10')
    put(b, 210, 250)
    put(b, 210, 150)
    return hits(run(b, 1.5)).length
  }
  expect(behind(false)).toBe(1)
  expect(behind(true)).toBe(2)
})

test('연속 사격: 강아지가 더 자주 쏜다', () => {
  const shots = (fast: boolean) => {
    const b = emptyField({ units: [makeUnit('dog', { attack: 0 })] })
    if (fast) gainSkill(b, 'dog-25')
    put(b, 210, 50)
    return run(b, 20).filter((e) => e.type === 'shoot').length
  }
  expect(shots(true)).toBeGreaterThan(shots(false))
})

test('둥지 부르기: 참새가 한 번에 더 쏜다', () => {
  const b = emptyField({ units: [makeUnit('sparrow')] })
  gainSkill(b, 'sparrow-25')
  put(b, 200, 200)
  run(b, 0.04)
  expect(b.shots).toHaveLength(2)
})

test('급소 노리기: 팀 전체가 보스에게만 더 큰 피해를 준다', () => {
  const damage = (role: 'normal' | 'midBoss', learned: boolean) => {
    const b = emptyField({ units: [makeUnit('dog', { attack: 1 }), makeUnit('cat', { attacksPerSec: 0 })] })
    if (learned) gainSkill(b, 'cat-25')
    spawnEnemy(b, { kind: 'blanket', element: 'fire', role, x: 200, y: 200 })
    return hits(run(b, 1))[0]!.damage
  }
  expect(damage('normal', true)).toBe(damage('normal', false))
  expect(damage('midBoss', true)).toBeGreaterThan(damage('midBoss', false))
})

test('burn: 맞은 뒤에도 계속 피해를 받다가 끝난다', () => {
  const b = withSkill('chick-1')
  put(b, 200, 200)
  run(b, 0.1)
  b.skills = []
  expect(hits(run(b, 2)).length).toBeGreaterThanOrEqual(3)
  run(b, 5)
  expect(hits(run(b, 2))).toHaveLength(0)
})

test('slow: 느려졌다가 원래 속도로 돌아온다', () => {
  const b = withSkill('owl-1')
  const e = put(b, 200, 100)
  run(b, 0.1)
  b.skills = []
  const moved = (seconds: number) => { const y = e.y; run(b, seconds); return e.y - y }
  expect(moved(1)).toBeLessThan(14 * 0.95)
  run(b, 5)
  expect(moved(1)).toBeCloseTo(14)
})

test('freeze: 얼어 있는 동안 움직이지도 때리지도 못한다', () => {
  const b = withSkill('owl-40')
  const e = put(b, 200, 352)
  const walking = put(b, 100, 100)
  run(b, 0.1)
  const y = walking.y
  expect(run(b, 1.5).some((ev) => ev.type === 'wall-hit')).toBe(false)
  expect(walking.y).toBe(y)
  b.skills = []
  expect(run(b, 5).some((ev) => ev.type === 'wall-hit' && ev.enemyId === e.id)).toBe(true)
  expect(walking.y).toBeGreaterThan(y)
})

test('stun: 잠시 멈춘다', () => {
  const b = withSkill('cat-40')
  const e = put(b, 200, 100)
  run(b, 0.1)
  const y = e.y
  run(b, 1)
  expect(e.y).toBe(y)
})

test('push: 적을 뒤로 밀어낸다', () => {
  const b = withSkill('mole-1')
  const e = put(b, 200, 200)
  run(b, 0.1)
  expect(e.y).toBeLessThan(180)
})

test('보스는 얼리거나 미는 효과를 절반만 받는다', () => {
  const pushed = (role: 'normal' | 'midBoss') => {
    const b = withSkill('mole-1')
    const e = spawnEnemy(b, { kind: 'blanket', element: 'earth', role, x: 200, y: 200 })
    e.speed = 0
    e.hp = 1e6
    run(b, 0.1)
    return 200 - e.y
  }
  expect(pushed('midBoss')).toBeCloseTo(pushed('normal') / 2)
})

test('강화할 때마다 위력이 40%씩 오른다', () => {
  const damage = (ranks: number) => {
    const b = withSkill('cat-1', ranks)
    put(b, 200, 200)
    return hits(run(b, 0.1))[0]!.damage
  }
  expect(damage(2) / damage(1)).toBeCloseTo(1.4)
  expect(damage(3) / damage(1)).toBeCloseTo(1.8)
})

test('적이 없으면 스킬을 아껴 둔다', () => {
  const b = withSkill('owl-40')
  expect(run(b, 5).some((e) => e.type === 'skill')).toBe(false)
  put(b, 200, 200)
  expect(run(b, 0.1).some((e) => e.type === 'skill')).toBe(true)
})

/** 이것이 없으면 쓰지 않고 기다리는 스킬들이 쓸 수 있게 갖춰 준다 */
const ready: Record<string, (b: Battle) => void> = {
  'fox-25': (b) => gainSkill(b, 'fox-1'),
  'parrot-10': (b) => gainSkill(b, 'cat-1'),
  'parrot-40': (b) => gainSkill(b, 'cat-1'),
  'link-chorus': (b) => gainSkill(b, 'cat-1'),
  'squirrel-10': (b) => { b.acorns = SKILL.squirrel10.min },
  'duck-10': (b) => { b.wallHp = b.wallMaxHp / 2 },
}

test('스킬 64개와 링크 15개가 모두 실제로 작동한다', () => {
  const ids = Object.keys(SKILLS).filter((id) => id !== 'dog-bullet')
  expect(ids).toHaveLength(79)
  for (const id of ids) {
    if (SKILLS[id]!.effect.type === 'passive') continue
    const units = [...new Set([SKILLS[id]!.owner, 'cat' as const])]
    const b = emptyField({ units: units.map((u) => makeUnit(u, { attacksPerSec: 0 })), wallHp: 1000 })
    ready[id]?.(b)
    gainSkill(b, id)
    put(b, 200, FIELD.wallY - 30)
    expect(run(b, 0.2).some((e) => e.type === 'skill' && e.skill === id), id).toBe(true)
  }
})
