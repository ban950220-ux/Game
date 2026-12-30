import { describe, expect, test } from 'vitest'
import type { Battle } from '../../../src/core/battle/types'
import { spawnEnemy } from '../../../src/core/battle/waves'
import type { CompanionId } from '../../../src/core/types'
import { emptyField, HUGE, makeUnit, run } from '../../helpers'

const field = (id: CompanionId, star: number, over: { attacksPerSec?: number; wallHp?: number; withDog?: boolean } = {}) => {
  const { attacksPerSec = 0, wallHp = 1000, withDog = false } = over
  const units = [makeUnit(id, { star, attacksPerSec, attack: 100 })]
  if (withDog) units.push(makeUnit('dog', { attack: 100, attacksPerSec: 1 }))
  return emptyField({ units, wallHp })
}
const put = (b: Battle, x: number, y: number, o: { hp?: number; boss?: boolean } = {}) => {
  const e = spawnEnemy(b, { kind: 'blanket', element: 'fire', role: o.boss ? 'midBoss' : 'normal', x, y })
  e.hp = e.maxHp = e.baseHp = o.hp ?? HUGE
  return e
}

test('부엉이 얼음 결계: 방어선 앞에서만 느려지고, 5성은 더 느려진다', () => {
  const moved = (star: number, y: number) => {
    const b = field('owl', star)
    const e = put(b, 200, y)
    run(b, 1)
    return e.y - y
  }
  expect(moved(3, 60)).toBeCloseTo(moved(2, 60))
  expect(moved(3, 280)).toBeLessThan(moved(2, 280))
  expect(moved(5, 280)).toBeLessThan(moved(3, 280))
})

test('병아리 화끈한 마무리: 병아리가 쓰러뜨린 적이 터지고, 5성은 누가 쓰러뜨려도 터진다', () => {
  const splash = (star: number, killer: 'chick' | 'dog') => {
    const b = field('chick', star)
    const victim = put(b, 200, 200, { hp: 1 })
    const near = put(b, 220, 200)
    const far = put(b, 200, 40)
    victim.hp = 0
    victim.lastHitBy = killer
    run(b, 0.04)
    expect(far.hp).toBe(HUGE)
    return HUGE - near.hp
  }
  expect(splash(2, 'chick')).toBe(0)
  expect(splash(3, 'chick')).toBeGreaterThan(0)
  expect(splash(3, 'dog')).toBe(0)
  expect(splash(5, 'dog')).toBeGreaterThan(0)
})

test('쓰러뜨린 캐릭터가 누구인지 기억한다', () => {
  const b = field('chick', 3, { withDog: true })
  const e = put(b, 210, 300)
  run(b, 1)
  expect(e.lastHitBy).toBe('dog')
})

test('두더지 새싹 응원: 10초마다 방어선을 회복하고, 5성은 두 배이며, 최대치를 넘지 않는다', () => {
  const healed = (star: number, from = 500) => {
    const b = field('mole', star)
    b.wallHp = from
    run(b, 9.5)
    expect(b.wallHp).toBe(from)
    run(b, 1)
    return b.wallHp - from
  }
  expect(healed(2)).toBe(0)
  expect(healed(3)).toBeGreaterThan(0)
  expect(healed(5)).toBeCloseTo(healed(3) * 2)
  expect(healed(5, 999)).toBe(1)
})

test('참새 짹짹 신호: 팀 전체의 공격 속도가 빨라지고, 5성은 더 빨라진다', () => {
  const shots = (star: number) => {
    const b = field('sparrow', star, { withDog: true })
    put(b, 200, 100)
    return run(b, 20).filter((e) => e.type === 'shoot' && e.unit === 'dog').length
  }
  expect(shots(3)).toBeGreaterThan(shots(2))
  expect(shots(5)).toBeGreaterThan(shots(3))
})

describe('책벌레 밑줄 긋기', () => {
  const dogDamage = (star: number, boss = false) => {
    const b = field('worm', star, { withDog: true, attacksPerSec: 5 })
    put(b, 210, 250, { boss })
    const hits = run(b, 3).filter((e) => e.type === 'hit' && e.unit === 'dog')
    const last = hits.at(-1)
    return last?.type === 'hit' ? last.damage : 0
  }
  test('책벌레가 맞힌 적은 받는 피해가 늘어난다', () => {
    expect(dogDamage(2)).toBeCloseTo(100)
    expect(dogDamage(3)).toBeGreaterThan(105)
  })
  test('5성은 보스에게 효과가 2배다', () => {
    const bonus = (star: number, boss: boolean) => dogDamage(star, boss) - 100
    expect(bonus(5, false)).toBeCloseTo(bonus(3, false))
    expect(bonus(3, true)).toBeCloseTo(bonus(3, false))
    expect(bonus(5, true)).toBeCloseTo(bonus(3, true) * 2)
  })
})

describe('길고양이 아홉 목숨', () => {
  const breakWall = (b: Battle) => {
    b.wallHp = 0
    run(b, 0.04)
    return b.status
  }
  test('3성부터 한 판에 한 번 버틴다', () => {
    expect(breakWall(field('cat', 2))).toBe('lost')
    const b = field('cat', 3)
    expect(breakWall(b)).toBe('running')
    expect(b.wallHp).toBeGreaterThan(0)
    expect(breakWall(b)).toBe('lost')
  })
  test('버틴 직후 잠깐은 방어선이 깎이지 않는다', () => {
    const b = field('cat', 3)
    const e = put(b, 200, 352)
    breakWall(b)
    const hp = b.wallHp
    e.attackIn = 0
    run(b, 1)
    expect(b.wallHp).toBe(hp)
    run(b, 5)
    expect(b.status).toBe('lost')
  })
  test('5성은 체력 30%를 회복한다', () => {
    const b = field('cat', 5)
    breakWall(b)
    expect(b.wallHp).toBeCloseTo(300)
  })
})
