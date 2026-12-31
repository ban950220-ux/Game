import { describe, expect, test } from 'vitest'
import { damageEnemy } from '../../../src/core/battle/combat'
import type { Battle, BattleEvent, Enemy, EnemyKind, EnemyRole } from '../../../src/core/battle/types'
import { spawnEnemy } from '../../../src/core/battle/waves'
import { ENEMY, GUARD, WAVE } from '../../../src/data/balance'
import { ENEMIES } from '../../../src/data/enemies'
import { emptyField, run } from '../../helpers'

const put = (b: Battle, kind: EnemyKind, over: { x?: number; y?: number; role?: EnemyRole } = {}) =>
  spawnEnemy(b, { kind, element: 'fire', x: 200, y: 100, ...over })
const plain = { unit: 'dog', element: null, crit: false } as const
const hurt = (b: Battle, e: Enemy, amount: number) => {
  const before = e.hp
  damageEnemy(b, e, amount, plain, [])
  return before - e.hp
}

describe('설거지 탑', () => {
  test('쓰러지면 그 자리에 같은 속성의 접시 두 장이 남는다', () => {
    const b = emptyField()
    put(b, 'dishes', { x: 200, y: 150 }).hp = 0
    run(b, 0.04)
    expect(b.enemies.map((e) => [e.kind, e.element, e.role])).toEqual([['plate', 'fire', 'normal'], ['plate', 'fire', 'normal']])
    for (const e of b.enemies) expect(Math.hypot(e.x - 200, e.y - 150)).toBeLessThan(40)
    expect(b.enemies[0]!.x).not.toBe(b.enemies[1]!.x)
  })

  test('접시는 더 갈라지지 않는다', () => {
    const b = emptyField()
    put(b, 'plate').hp = 0
    run(b, 0.04)
    expect(b.enemies).toEqual([])
  })

  test('마지막 적이어도 접시까지 잡아야 이긴다', () => {
    const b = emptyField()
    b.wave = WAVE.count
    b.queue = []
    put(b, 'dishes').hp = 0
    run(b, 0.04)
    expect(b.status).toBe('running')
    for (const e of b.enemies) e.hp = 0
    run(b, 0.04)
    expect(b.status).toBe('won')
  })

  test('벽 끝에서 쓰러져도 접시가 전장 밖으로 나가지 않는다', () => {
    const b = emptyField()
    put(b, 'dishes', { x: 370 }).hp = 0
    run(b, 0.04)
    for (const e of b.enemies) expect(e.x).toBeLessThanOrEqual(370)
  })
})

describe('소파 감자', () => {
  test('체력이 절반을 넘는 동안은 피해를 절반만 받는다', () => {
    const b = emptyField()
    const e = put(b, 'potato')
    expect(hurt(b, e, 10)).toBeCloseTo(10 * GUARD)
    e.hp = e.maxHp * 0.49
    expect(hurt(b, e, 10)).toBeCloseTo(10)
  })

  test('막은 피해인지 화면에 알린다', () => {
    const b = emptyField()
    const e = put(b, 'potato')
    const events: BattleEvent[] = []
    damageEnemy(b, e, 1, plain, events)
    e.hp = e.maxHp * 0.4
    damageEnemy(b, e, 1, plain, events)
    expect(events.map((q) => q.type === 'hit' && q.guarded)).toEqual([true, false])
  })

  test('다른 적의 피해는 줄지 않는다', () => {
    const b = emptyField()
    expect(hurt(b, put(b, 'blanket'), 10)).toBeCloseTo(10)
  })

  test('중간 보스일 때도 쓰러뜨리는 데 드는 피해가 다른 적과 같다', () => {
    const need = (kind: EnemyKind) => {
      const b = emptyField()
      const e = put(b, kind, { role: 'midBoss' })
      const small = e.maxHp / 1000
      let hits = 0
      while (e.hp > 0) {
        damageEnemy(b, e, small, plain, [])
        hits++
      }
      return hits * small
    }
    expect(need('potato') / need('blanket')).toBeCloseTo(1, 1)
  })
})

describe('리모컨 유령', () => {
  const fall = (setup: (b: Battle) => void) => {
    const b = emptyField()
    const e = put(b, 'blanket', { x: 200, y: 100 })
    setup(b)
    run(b, 1)
    return e.y - 100
  }
  const normal = ENEMIES.blanket.speed
  const { radius, value } = ENEMY.remote.haste

  test('곁에 있는 적이 빨라진다', () => {
    expect(fall((b) => put(b, 'remote', { x: 210 }))).toBeCloseTo(normal * (1 + value))
    expect(fall((b) => put(b, 'remote', { x: 200 - radius - 30 }))).toBeCloseTo(normal)
  })

  test('둘이 겹쳐도 더 빨라지지 않고, 자기 자신은 빨라지지 않는다', () => {
    expect(fall((b) => { put(b, 'remote', { x: 210 }); put(b, 'remote', { x: 190 }) })).toBeCloseTo(normal * (1 + value))
    const b = emptyField()
    const ghost = put(b, 'remote')
    run(b, 1)
    expect(ghost.y - 100).toBeCloseTo(ENEMIES.remote.speed)
  })

  test('쓰러지면 원래 빠르기로 돌아온다', () => {
    const b = emptyField()
    const e = put(b, 'blanket')
    put(b, 'remote', { x: 210 }).hp = 0
    run(b, 0.04)
    const from = e.y
    run(b, 1)
    expect(e.y - from).toBeCloseTo(normal)
  })
})

test('배달 봉투는 이불 유령보다 두 배 넘게 빨리 방어선에 닿는다', () => {
  const reach = (kind: EnemyKind) => {
    const b = emptyField()
    put(b, kind)
    let seconds = 0
    while (!run(b, 0.1).some((e) => e.type === 'wall-hit')) seconds += 0.1
    return seconds
  }
  expect(reach('blanket') / reach('delivery')).toBeGreaterThan(2)
})
