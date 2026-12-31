import { describe, expect, test } from 'vitest'
import { createBattle, step } from '../../../src/core/battle/battle'
import { damageEnemy } from '../../../src/core/battle/combat'
import type { Battle, BattleEvent, Enemy, EnemyKind, EnemyRole } from '../../../src/core/battle/types'
import { spawnEnemy } from '../../../src/core/battle/waves'
import { ENEMY, FIELD, GUARD, WAVE } from '../../../src/data/balance'
import { ENEMIES } from '../../../src/data/enemies'
import { emptyField, makeInput, makePlan, run } from '../../helpers'

const put = (b: Battle, kind: EnemyKind, over: { x?: number; y?: number; role?: EnemyRole; pair?: number } = {}) =>
  spawnEnemy(b, { kind, element: 'fire', x: 200, y: 100, ...over })
const stop = (b: Battle, e: Enemy, seconds: number) => {
  e.statuses = [{ kind: 'stun', until: b.time + seconds, value: 0, unit: 'cat', element: 'electric', nextTick: 0 }]
}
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

describe('구겨진 종이공', () => {
  const { distance, rest } = ENEMY.paper.hop

  test('맞으면 옆으로 튕기고, 튕긴 직후에는 다시 튕기지 않는다', () => {
    const b = emptyField()
    const e = put(b, 'paper')
    hurt(b, e, 1)
    run(b, rest / 2)
    const first = e.x
    expect(Math.abs(first - 200)).toBeCloseTo(distance)
    hurt(b, e, 1)
    run(b, rest / 4)
    expect(e.x).toBe(first)
    run(b, rest / 2)
    hurt(b, e, 1)
    run(b, rest / 2)
    expect(Math.abs(e.x - first)).toBeCloseTo(distance)
  })

  test('벽에 붙어 있으면 안쪽으로 튕긴다', () => {
    for (const [x, sign] of [[FIELD.spawnLeft, 1], [FIELD.spawnRight, -1]] as const) {
      const b = emptyField()
      const e = put(b, 'paper', { x })
      hurt(b, e, 1)
      run(b, rest / 2)
      expect((e.x - x) * sign).toBeCloseTo(distance)
    }
  })

  test('기절했으면 튕기지 못한다', () => {
    const b = emptyField()
    const e = put(b, 'paper')
    stop(b, e, 5)
    hurt(b, e, 1)
    run(b, 1)
    expect(e.x).toBe(200)
  })

  test('다른 적은 맞아도 옆으로 가지 않는다', () => {
    const b = emptyField()
    const e = put(b, 'dust')
    hurt(b, e, 1)
    run(b, 1)
    expect(e.x).toBe(200)
  })
})

describe('졸린 책', () => {
  const { every, radius, value } = ENEMY.dozy.mend
  const field = () => {
    const b = emptyField()
    const book = put(b, 'dozy')
    const near = put(b, 'blanket', { x: 200 + radius * 0.6 })
    const far = put(b, 'blanket', { x: 200, y: 100 + radius * 2 })
    for (const e of [book, near, far]) e.hp = e.maxHp * 0.3
    return { b, book, near, far, before: near.hp }
  }

  test('때마다 곁의 적만 채워 주고, 자기는 채우지 않는다', () => {
    const { b, book, near, far, before } = field()
    expect(run(b, every - 0.1).some((e) => e.type === 'foe-act')).toBe(false)
    const acts = run(b, 0.2).filter((e) => e.type === 'foe-act')
    expect(acts).toMatchObject([{ kind: 'dozy', enemyId: book.id }])
    expect(near.hp - before).toBeCloseTo(book.maxHp * value)
    expect(far.hp).toBeCloseTo(far.maxHp * 0.3)
    expect(book.hp).toBeCloseTo(book.maxHp * 0.3)
  })

  test('졸린 책끼리는 채워 주지 않는다. 서로 채우면 판이 끝나지 않는다', () => {
    const { b, book, near } = field()
    const other = put(b, 'dozy', { x: 200 - radius * 0.6 })
    other.hp = other.maxHp * 0.3
    near.hp = near.maxHp
    run(b, every * 3)
    for (const e of [book, other]) expect(e.hp).toBeCloseTo(e.maxHp * 0.3)
  })

  test('최대 체력을 넘겨 채우지 않는다', () => {
    const { b, near } = field()
    near.hp = near.maxHp - 0.5
    run(b, every + 0.1)
    expect(near.hp).toBe(near.maxHp)
  })

  test('다친 적이 없으면 펼치지 않고 기다렸다가, 다치면 바로 채워 준다', () => {
    const { b, near, far } = field()
    near.hp = near.maxHp
    far.hp = far.maxHp
    expect(run(b, every * 2).some((e) => e.type === 'foe-act')).toBe(false)
    near.hp *= 0.5
    expect(run(b, 0.1).filter((e) => e.type === 'foe-act')).toHaveLength(1)
  })

  test('기절한 동안은 펼치지 못한다', () => {
    const { b, book, near, before } = field()
    stop(b, book, every * 2)
    run(b, every * 2 - 0.1)
    expect(near.hp).toBeCloseTo(before)
  })
})

describe('짝 잃은 신발', () => {
  const pairs = (b: Battle) => {
    const groups = new Map<number | null, Enemy[]>()
    for (const e of b.enemies) if (e.kind === 'shoe') groups.set(e.pair, [...(groups.get(e.pair) ?? []), e])
    return groups
  }

  test('둘씩 짝을 지어 나온다. 중간 보스에게도 짝이 있다', () => {
    const plan = makePlan({ stage: 44, midBoss: { kind: 'shoe', element: 'water' } })
    const b = createBattle(makeInput({ plan, units: [], wallHp: 1e12 }))
    let mid = null as Enemy | null
    for (let i = 0; i < WAVE.count * WAVE.every * 30; i++) {
      step(b)
      mid ??= b.enemies.find((e) => e.role === 'midBoss') ?? null
    }
    expect(b.queue).toEqual([])
    const groups = pairs(b)
    expect(groups.size).toBeGreaterThan(5)
    for (const [pair, both] of groups) {
      expect(pair).not.toBeNull()
      expect(both).toHaveLength(2)
    }
    expect(groups.get(mid!.pair)!.map((e) => e.role).sort()).toEqual(['midBoss', 'normal'])
  })

  test('한 짝이 쓰러지면 남은 짝만 빨라진다', () => {
    const b = emptyField()
    const [a, mate, other] = [1, 1, 2].map((pair, i) => put(b, 'shoe', { x: 100 + i * 60, pair })) as [Enemy, Enemy, Enemy]
    a.hp = 0
    expect(run(b, 0.04).filter((e) => e.type === 'foe-act')).toMatchObject([{ kind: 'shoe', enemyId: mate.id }])
    const from = [mate.y, other.y]
    run(b, 1)
    expect(mate.y - from[0]!).toBeCloseTo(mate.speed * ENEMY.shoe.anger, 0)
    expect(other.y - from[1]!).toBeCloseTo(other.speed, 0)
  })

  test('둘이 함께 쓰러지면 아무도 화내지 않는다', () => {
    const b = emptyField()
    for (const e of [put(b, 'shoe', { pair: 1 }), put(b, 'shoe', { pair: 1 })]) e.hp = 0
    expect(run(b, 0.04).filter((e) => e.type === 'foe-act')).toEqual([])
  })
})

describe('고집 센 우산', () => {
  const { blocks, midBlocks } = ENEMY.umbrella

  test('처음 몇 번은 세기와 상관없이 튕겨 내고, 그다음부터는 그대로 아프다', () => {
    const b = emptyField()
    const e = put(b, 'umbrella')
    const events: BattleEvent[] = []
    for (let i = 0; i < blocks; i++) damageEnemy(b, e, 1e9, plain, events)
    expect(e.hp).toBe(e.maxHp)
    expect(events.filter((x) => x.type === 'hit')).toEqual(Array(blocks).fill(expect.objectContaining({ blocked: true, damage: 0 })))
    expect(hurt(b, e, 10)).toBeCloseTo(10)
  })

  test('중간 보스는 더 여러 번 튕겨 낸다', () => {
    const b = emptyField()
    const e = put(b, 'umbrella', { role: 'midBoss' })
    for (let i = 0; i < midBlocks; i++) expect(hurt(b, e, 10)).toBe(0)
    expect(midBlocks).toBeGreaterThan(blocks)
    expect(hurt(b, e, 10)).toBeCloseTo(10)
  })
})
