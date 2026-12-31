import { describe, expect, test } from 'vitest'
import { gainSkill } from '../../../src/core/battle/skills'
import type { Battle } from '../../../src/core/battle/types'
import { spawnEnemy } from '../../../src/core/battle/waves'
import { ITEM } from '../../../src/data/balance'
import type { GunKind } from '../../../src/data/items'
import { emptyField, HUGE, makeUnit, run } from '../../helpers'

const field = (gun: GunKind) => emptyField({ units: [makeUnit('dog', { attack: 100, attacksPerSec: 1 })], gun })
const put = (b: Battle, x: number, y: number) => {
  const e = spawnEnemy(b, { kind: 'dust', element: 'fire', x, y })
  Object.assign(e, { hp: HUGE, maxHp: HUGE, baseHp: HUGE, speed: 0 })
  return e
}
const lost = (e: { hp: number }) => HUGE - e.hp
const shoots = (b: Battle, seconds: number) => run(b, seconds).filter((e) => e.type === 'shoot').length

describe('삑삑이 기관총', () => {
  test('한 발은 약하지만 그만큼 더 자주 쏜다', () => {
    const { speed, power } = ITEM.rapid
    expect(speed).toBeGreaterThan(1)
    expect(power).toBeLessThan(1)
    const [pistol, rapid] = [field('single'), field('rapid')]
    for (const b of [pistol, rapid]) put(b, 210, 100)
    expect(shoots(rapid, 40) / shoots(pistol, 40)).toBeCloseTo(speed, 1)
    expect(rapid.shots[0]!.damage).toBeCloseTo(100 * power)
  })
})

describe('테니스공 바주카', () => {
  test('느리게 쏘고, 맞은 자리의 적이 함께 다친다', () => {
    const b = field('blast')
    const [hit, near, far] = [put(b, 210, 200), put(b, 210 + ITEM.blast.radius - 5, 195), put(b, 40, 60)]
    const events = run(b, 0.9)
    expect(events.filter((e) => e.type === 'shoot')).toHaveLength(1)
    expect(lost(hit)).toBeCloseTo(100 * ITEM.blast.power)
    expect(lost(near)).toBeCloseTo(100 * ITEM.blast.power * ITEM.blast.splash)
    expect(lost(far)).toBe(0)
    expect(events.filter((e) => e.type === 'blast')).toMatchObject([{ radius: ITEM.blast.radius }])
  })

  test('권총보다 드물게 쏜다', () => {
    const [pistol, bazooka] = [field('single'), field('blast')]
    for (const b of [pistol, bazooka]) put(b, 210, 100)
    expect(shoots(bazooka, 60) / shoots(pistol, 60)).toBeCloseTo(ITEM.blast.speed, 1)
  })
})

describe('황금 뼈다귀 총', () => {
  test('열 번째마다 커다란 뼈다귀가 한 줄을 꿰뚫는다', () => {
    const b = field('golden')
    const line = [300, 220, 140].map((y) => put(b, 210, y))
    run(b, ITEM.golden.every - 2 + 0.9)
    expect(line.map((e) => lost(e) > 0)).toEqual([true, false, false])
    run(b, 1)
    for (const e of line) expect(lost(e)).toBeGreaterThanOrEqual(100 * ITEM.golden.power)
  })

  test('총알 추가를 배워도 커다란 뼈다귀는 하나다', () => {
    const b = field('golden')
    gainSkill(b, 'dog-1')
    put(b, 210, 60)
    let big = 0
    const seen = new Set<number>()
    for (let i = 0; i < 30 * ITEM.golden.every; i++) {
      run(b, 1 / 30)
      for (const s of b.shots) if (s.big && !seen.has(s.id)) { seen.add(s.id); big++ }
    }
    expect(big).toBe(1)
  })
})

test('동료의 총알은 강아지의 총과 상관없다', () => {
  const b = emptyField({ units: [makeUnit('cat', { attack: 100 })], gun: 'blast' })
  put(b, 200, 200)
  run(b, 0.1)
  expect(b.shots).toMatchObject([{ blast: 0, big: false }])
})
