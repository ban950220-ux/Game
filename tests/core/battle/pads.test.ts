import { describe, expect, test } from 'vitest'
import type { Battle, PadStats } from '../../../src/core/battle/types'
import { spawnEnemy } from '../../../src/core/battle/waves'
import { BOSS_ACT, COMBAT, FIELD, ITEM, SPECIAL } from '../../../src/data/balance'
import type { Grade } from '../../../src/data/items'
import { emptyField, HUGE, makeUnit, run } from '../../helpers'

const GRADES: Grade[] = [0, 1, 2, 3]
const field = (pad?: PadStats, units = [makeUnit('dog', { attack: 100, attacksPerSec: 0 })]) => emptyField({ units, wallHp: 1000, pad })
/** 방어선 앞에 붙어서 1초에 한 번 때리는 적 */
const atWall = (b: Battle, damage = 10) => {
  const e = spawnEnemy(b, { kind: 'dust', element: 'wood', x: 200, y: FIELD.wallY })
  return Object.assign(e, { hp: HUGE, maxHp: HUGE, baseHp: HUGE, speed: 0, damage })
}
const strikes = (b: Battle, seconds: number) => run(b, seconds).filter((e) => e.type === 'wall-hit').length

describe('푹신 방석', () => {
  /** 다음 웨이브가 시작될 때까지 채워진 양 */
  const healed = (b: Battle) => {
    b.wallHp = 500
    b.queue = []
    b.nextWaveAt = b.time
    const events = run(b, 0.04)
    expect(events.some((e) => e.type === 'wave')).toBe(true)
    return { amount: b.wallHp - 500, shown: events.filter((e) => e.type === 'pad-heal').length }
  }

  test('웨이브가 끝나고 다음 웨이브로 넘어갈 때 등급만큼 채운다', () => {
    for (const grade of GRADES) {
      const { amount, shown } = healed(field({ kind: 'puffy', grade }))
      expect(amount).toBeCloseTo(1000 * ITEM.pad.puffy[grade])
      expect(shown).toBe(1)
    }
    expect(healed(field()).amount).toBe(0)
    expect(healed(field({ kind: 'cool', grade: 3 })).amount).toBe(0)
  })

  const nextWave = (b: Battle, wallHp: number) => {
    Object.assign(b, { wallHp, queue: [], nextWaveAt: b.time })
    run(b, 0.04)
    return [b.wallHp, b.shield]
  }

  test('가득 차서 넘친 만큼은 보호막이 되고, 웨이브마다 쌓이지는 않는다', () => {
    const full = 1000 * ITEM.pad.puffy[3]
    const b = field({ kind: 'puffy', grade: 3 })
    expect(nextWave(b, 1000 - full / 4)).toEqual([1000, expect.closeTo(full * 0.75)])
    expect(nextWave(b, 1000)).toEqual([1000, expect.closeTo(full)])
    expect(nextWave(b, 1000)).toEqual([1000, expect.closeTo(full)])
  })

  test("거북이 러너의 보호막에는 더해진다", () => {
    const b = field({ kind: 'puffy', grade: 1 }, [makeUnit('turtle', { attacksPerSec: 0, star: 3 })])
    const both = 1000 * (ITEM.pad.puffy[1] + SPECIAL.turtle.shield[0])
    expect(nextWave(b, 1000)).toEqual([1000, expect.closeTo(both)])
    expect(nextWave(b, 1000)).toEqual([1000, expect.closeTo(both)])
  })

  test('목욕 오리의 뽀송뽀송이 함께 듣는다', () => {
    const duck = field({ kind: 'puffy', grade: 1 }, [makeUnit('duck', { attacksPerSec: 0, star: 3 })])
    expect(healed(duck).amount).toBeCloseTo(1000 * ITEM.pad.puffy[1] * (1 + SPECIAL.duck.more[0]))
  })

  test('첫 웨이브가 시작될 때는 채우지 않는다', () => {
    const b = field({ kind: 'puffy', grade: 3 })
    Object.assign(b, { wave: 0, wallHp: 500, nextWaveAt: b.time })
    run(b, 0.04)
    expect(b.wave).toBe(1)
    expect(b.wallHp).toBe(500)
  })
})

describe('쿨매트', () => {
  test('방어선 앞의 적이 등급만큼 뜸하게 때린다', () => {
    const count = (pad?: PadStats) => {
      const b = field(pad)
      atWall(b)
      return strikes(b, 60)
    }
    const plain = count()
    expect(plain).toBeGreaterThanOrEqual(59)
    for (const grade of GRADES) {
      const every = COMBAT.enemyAttackEvery * (1 + ITEM.pad.cool[grade])
      expect(Math.abs(count({ kind: 'cool', grade }) - 60 / every)).toBeLessThanOrEqual(1)
    }
  })

  test("빨래 너구리의 '미끌미끌 바닥'과 겹친다", () => {
    const b = field({ kind: 'cool', grade: 2 }, [makeUnit('raccoon', { attacksPerSec: 0, star: 3 })])
    atWall(b)
    const every = COMBAT.enemyAttackEvery * (1 + ITEM.pad.cool[2]) * (1 + SPECIAL.raccoon.slip[0])
    expect(Math.abs(strikes(b, 60) - 60 / every)).toBeLessThanOrEqual(1)
  })
})

describe('지압 매트', () => {
  test('방어선을 때린 적만 그때마다 강아지 공격력만큼 되돌려받는다', () => {
    for (const grade of GRADES) {
      const b = field({ kind: 'pressure', grade })
      const [near, far] = [atWall(b), Object.assign(atWall(b), { y: 100 })]
      const n = strikes(b, 3.5)
      expect(n).toBe(3)
      expect(HUGE - near.hp).toBeCloseTo(n * 100 * ITEM.pad.pressure[grade], 0)
      expect(far.hp).toBe(HUGE)
    }
  })

  test('방어선이 깎이지 않는 동안에도 되돌려준다', () => {
    const b = field({ kind: 'pressure', grade: 0 })
    b.safeUntil = 100
    const e = atWall(b)
    run(b, 1.5)
    expect(b.wallHp).toBe(1000)
    expect(e.hp).toBeLessThan(HUGE)
  })

  test('멀리서 번개로 때리는 비 온대도 되돌려받는다', () => {
    const b = field({ kind: 'pressure', grade: 3 })
    const boss = spawnEnemy(b, { kind: 'blanket', element: 'electric', role: 'mainBoss', boss: 'rainy-day', x: 200, y: BOSS_ACT.rain.stopY })
    Object.assign(boss, { hp: HUGE, maxHp: HUGE, baseHp: HUGE })
    const hits = strikes(b, 20)
    expect(hits).toBeGreaterThan(0)
    expect(boss.hp).toBeLessThan(HUGE)
  })
})

test('등급이 높을수록 성격이 뚜렷해진다', () => {
  for (const values of Object.values(ITEM.pad)) {
    expect(values).toHaveLength(4)
    expect([...values]).toEqual([...values].sort((a, c) => a - c))
    expect(new Set(values).size).toBe(4)
  }
})
