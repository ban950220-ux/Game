import { describe, expect, test } from 'vitest'
import { goldForHours } from '../../src/core/economy'
import { buildBattleInput, pendingIdle, reduce } from '../../src/core/game'
import { equipBest, equipBonus, mergeAll } from '../../src/core/items'
import { newGame, type GameState, type Item } from '../../src/core/state'
import { ITEM } from '../../src/data/balance'
import type { Grade, ItemKind } from '../../src/data/items'
import { spawnEnemy } from '../../src/core/battle/waves'
import { gainSkill } from '../../src/core/battle/skills'
import { emptyField, HUGE, makePlan, makeUnit, run } from '../helpers'

const bag = (...list: [ItemKind, Grade][]): GameState => ({
  ...newGame(0, 1),
  nextId: 100,
  equipped: { gun: null, scarf: null, toy: null, pad: null },
  items: list.map(([kind, grade], i): Item => ({ uid: `t${i}`, kind, grade })),
})
const times = <T>(n: number, v: T): T[] => Array.from({ length: n }, () => v)
const contents = (s: GameState) => s.items.map((i) => `${i.kind}:${i.grade}`).sort()
const input = (s: GameState) => buildBattleInput(s, makePlan(), 1, { now: 0, tz: 0 })

describe('합치기', () => {
  test('일반 3개는 희귀 1개, 9개는 영웅 1개가 된다', () => {
    expect(contents(mergeAll(bag(...times(3, ['old-doll', 0] as [ItemKind, Grade]))))).toEqual(['old-doll:1'])
    expect(contents(mergeAll(bag(...times(9, ['old-doll', 0] as [ItemKind, Grade]))))).toEqual(['old-doll:2'])
    expect(contents(mergeAll(bag(...times(5, ['old-doll', 0] as [ItemKind, Grade]))))).toEqual(['old-doll:0', 'old-doll:0', 'old-doll:1'])
  })

  test('칸이나 등급이 다르면 합치지 않는다', () => {
    const s = bag(['old-doll', 0], ['old-doll', 0], ['old-doll', 1], ['red-scarf', 0], ['bone-pistol', 0])
    expect(contents(mergeAll(s))).toEqual(contents(s))
  })

  test('이름이 같은 것부터 합치고, 남은 것은 같은 칸 같은 등급끼리 지금 낀 것으로 합친다', () => {
    const s = bag(
      ['tug-rope', 1], ...times(4, ['old-doll', 0] as [ItemKind, Grade]), ['squeaky-ball', 0], ['tug-rope', 0], ['red-scarf', 0],
    )
    s.equipped.toy = 't0'
    // 인형 3개로 희귀 인형, 남은 인형과 공과 로프로 희귀 로프
    expect(contents(mergeAll(s))).toEqual(['old-doll:1', 'red-scarf:0', 'tug-rope:1', 'tug-rope:1'])
    expect(mergeAll(s).equipped.toy).toBe('t0')
  })

  test('그 칸이 비었거나 선물을 끼고 있으면 첫 재료의 이름을 따른다', () => {
    const three: [ItemKind, Grade][] = [['squeaky-ball', 0], ['old-doll', 0], ['tug-rope', 0]]
    expect(contents(mergeAll(bag(...three)))).toEqual(['squeaky-ball:1'])
    const s = bag(...three, ['soft-dumbbell', 2])
    s.equipped.toy = 't3'
    expect(contents(mergeAll(s))).toEqual(['soft-dumbbell:2', 'squeaky-ball:1'])
  })

  test('남은 것을 합쳐 나온 것도 위 등급에서 이어서 합친다', () => {
    const s = bag(['old-doll', 1], ['old-doll', 1], ['old-doll', 0], ['squeaky-ball', 0], ['tug-rope', 0])
    expect(contents(mergeAll(s))).toEqual(['old-doll:2'])
  })

  test('선물은 재료로 쓰지 않는다', () => {
    const s = bag(...times(3, ['soft-dumbbell', 2] as [ItemKind, Grade]), ['old-doll', 2], ['tug-rope', 2])
    expect(mergeAll(s)).toBe(s)
  })

  test('낀 아이템은 재료로 쓰지 않는다', () => {
    const s = bag(...times(3, ['red-scarf', 0] as [ItemKind, Grade]))
    s.equipped.scarf = 't1'
    expect(mergeAll(s)).toEqual(s)
  })

  test('영웅 3개는 전설 1개가 된다', () => {
    expect(contents(mergeAll(bag(...times(3, ['red-scarf', 2] as [ItemKind, Grade]))))).toEqual(['red-scarf:3'])
  })

  test('새로 만든 아이템의 번호는 겹치지 않는다', () => {
    const s = mergeAll(bag(...times(6, ['old-doll', 0] as [ItemKind, Grade]), ...times(3, ['red-scarf', 0] as [ItemKind, Grade])))
    expect(new Set(s.items.map((i) => i.uid)).size).toBe(3)
  })
})

describe('칸 강화', () => {
  const legends = (kind: ItemKind, n: number): [ItemKind, Grade][] => times(n, [kind, 3])
  const none = { gun: 0, scarf: 0, toy: 0, pad: 0 }

  test('이름이 같은 전설은 하나만 남기고, 남는 것 하나로 그 칸을 +1 한다', () => {
    const s = mergeAll(bag(...legends('red-scarf', 3), ...legends('puffy-pad', 2)))
    expect(contents(s)).toEqual(['puffy-pad:3', 'red-scarf:3'])
    expect(s.plus).toEqual({ ...none, scarf: 2, pad: 1 })
  })

  test('종류마다 하나뿐인 전설은 그대로 둔다', () => {
    const s = bag(...legends('red-scarf', 1), ...legends('check-scarf', 1), ...legends('bone-pistol', 1))
    expect(mergeAll(s)).toBe(s)
  })

  test('끼고 있는 것은 사라지지 않는다', () => {
    const s = bag(...legends('red-scarf', 3))
    s.equipped.scarf = 't1'
    const after = mergeAll(s)
    expect(after.items.map((i) => i.uid)).toEqual(['t1'])
    expect(after.equipped.scarf).toBe('t1')
    expect(after.plus.scarf).toBe(2)
  })

  test('선물은 재료로 쓰지 않는다', () => {
    const s = bag(...legends('soft-dumbbell', 3))
    expect(mergeAll(s)).toBe(s)
  })

  test('+5에서 멈추고 그 뒤에는 남겨 둔다', () => {
    const s = mergeAll(bag(...legends('old-doll', 9)))
    expect(s.plus.toy).toBe(ITEM.plusMax)
    expect(s.items).toHaveLength(9 - ITEM.plusMax)
    expect(mergeAll(s)).toBe(s)
  })

  test('영웅을 합쳐 나온 전설도 이어서 쓴다', () => {
    const s = mergeAll(bag(...legends('old-doll', 1), ...times(3, ['old-doll', 2] as [ItemKind, Grade])))
    expect(contents(s)).toEqual(['old-doll:3'])
    expect(s.plus.toy).toBe(1)
  })

  test('강화는 칸에 붙어서 바꿔 끼워도, 선물을 끼워도 그대로 듣는다', () => {
    const s = { ...bag(['red-scarf', 3], ['check-scarf', 1], ['blossom-wreath', 2]), plus: { ...none, scarf: 3 } }
    expect(equipBonus(reduce(s, { type: 'equip', uid: 't0' })).attack).toBeCloseTo(0.4 + 3 * ITEM.plus)
    expect(equipBonus(reduce(s, { type: 'equip', uid: 't1' })).wall).toBeCloseTo(0.1 + 3 * ITEM.plus)
    expect(equipBonus(reduce(s, { type: 'equip', uid: 't2' })).wall).toBeCloseTo(0.2 + 3 * ITEM.plus)
    // 빈 칸의 강화는 아무 일도 하지 않는다
    expect(equipBonus(s)).toMatchObject({ attack: 0, wall: 0 })
  })

  test('동료 공격력은 강화도 절반만 붙는다', () => {
    const s = { ...bag(['tug-rope', 3]), plus: { ...none, toy: 2 } }
    expect(equipBonus(equipBest(s)).friends).toBeCloseTo((0.4 + 2 * ITEM.plus) * ITEM.friends)
  })
})

describe('추천 장착', () => {
  test('칸마다 등급이 가장 높은 것을 낀다', () => {
    const s = equipBest(bag(['red-scarf', 0], ['check-scarf', 2], ['bone-pistol', 1], ['snack-shotgun', 0]))
    expect(s.equipped).toEqual({ gun: 't2', scarf: 't1', toy: null, pad: null })
  })

  test('등급이 같으면 지금 낀 것을 그대로 둔다', () => {
    const s = bag(['red-scarf', 1], ['check-scarf', 1])
    s.equipped.scarf = 't1'
    expect(equipBest(s).equipped.scarf).toBe('t1')
  })

  test('연속 도전을 켜 두면 판이 끝날 때 합치고 낀다', () => {
    const s = bag(...times(3, ['squeaky-ball', 0] as [ItemKind, Grade]))
    const end = reduce(s, { type: 'battle-end', stage: 1, wave: 1, won: false })
    expect(contents(end)).toEqual(['squeaky-ball:1'])
    expect(end.equipped.toy).toBe(end.items[0]!.uid)
  })
})

describe('효과', () => {
  const wearing = (...list: [ItemKind, Grade][]) => equipBest(bag(...list))
  const plain = input(bag())

  test('등급마다 5, 10, 20, 40%다', () => {
    expect(([0, 1, 2, 3] as Grade[]).map((g) => equipBonus(wearing(['red-scarf', g])).attack)).toEqual([0.05, 0.1, 0.2, 0.4])
  })

  test('영웅 빨간 스카프는 강아지 공격력을 20% 올리고 동료는 그대로다', () => {
    const got = input(wearing(['red-scarf', 2]))
    expect(got.units[0]!.attack / plain.units[0]!.attack).toBeCloseTo(1.2)
    expect(got.units[1]!.attack).toBe(plain.units[1]!.attack)
  })

  test('총과 스카프의 공격력은 더해진다', () => {
    expect(equipBonus(wearing(['red-scarf', 2], ['bone-pistol', 1])).attack).toBeCloseTo(0.3)
  })

  test('체크 스카프는 방어선, 삑삑이 공은 공격 속도, 낡은 인형은 방치 골드를 올린다', () => {
    expect(input(wearing(['check-scarf', 1])).wallHp / plain.wallHp).toBeCloseTo(1.1)
    expect(input(wearing(['squeaky-ball', 1])).units[0]!.attacksPerSec / plain.units[0]!.attacksPerSec).toBeCloseTo(1.1)
    const doll = wearing(['old-doll', 3])
    const hour = { now: 3_600_000, tz: 0 }
    expect(pendingIdle(doll, hour) / pendingIdle(bag(), hour)).toBeCloseTo(1.4)
    expect(goldForHours(doll, 1) / goldForHours(bag(), 1)).toBeCloseTo(1.4)
  })

  test('방울 목걸이는 강아지 치명타를, 터그 로프는 동료 공격력을 올린다', () => {
    const collar = input(wearing(['bell-collar', 2]))
    expect(collar.units[0]!.critChance - plain.units[0]!.critChance).toBeCloseTo(0.2)
    expect(collar.units[1]!.critChance).toBe(plain.units[1]!.critChance)
    const rope = input(wearing(['tug-rope', 2]))
    expect(rope.units[0]!.attack).toBe(plain.units[0]!.attack)
    for (const i of [1, 2]) expect(rope.units[i]!.attack / plain.units[i]!.attack).toBeCloseTo(1 + 0.2 * ITEM.friends)
  })

  test('선물도 저마다의 능력을 올린다', () => {
    expect(input(wearing(['blossom-wreath', 2])).wallHp / plain.wallHp).toBeCloseTo(1.2)
    expect(input(wearing(['soft-dumbbell', 2])).units[0]!.attack / plain.units[0]!.attack).toBeCloseTo(1.2)
    expect(input(wearing(['bookmark-ribbon', 2])).units[1]!.attack / plain.units[1]!.attack).toBeCloseTo(1 + 0.2 * ITEM.friends)
    expect(equipBonus(wearing(['feather-duster', 3])).idle).toBe(0.4)
  })

  test('낀 총이 쏘는 방식을 정한다', () => {
    const guns: [ItemKind, string][] = [
      ['bone-pistol', 'single'], ['snack-shotgun', 'spread'], ['squeaky-machinegun', 'rapid'],
      ['tennis-bazooka', 'blast'], ['golden-bone-gun', 'golden'],
    ]
    for (const [kind, gun] of guns) expect(input(wearing([kind, 0])).gun, kind).toBe(gun)
    expect(plain.gun).toBe('single')
  })

  test('방석은 등급만큼 방어선을 올리고, 낀 방석의 성격이 전투로 간다', () => {
    const pads: [ItemKind, string][] = [['puffy-pad', 'puffy'], ['cool-mat', 'cool'], ['pressure-mat', 'pressure']]
    for (const [kind, pad] of pads) {
      const got = input(wearing([kind, 2]))
      expect(got.wallHp / plain.wallHp).toBeCloseTo(1.2)
      expect(got.pad).toEqual({ kind: pad, grade: 2 })
    }
    expect(plain.pad).toBeUndefined()
  })

  test('가지고 있지 않은 아이템은 낄 수 없다', () => {
    const s = bag(['red-scarf', 0])
    expect(reduce(s, { type: 'equip', uid: 'nope' })).toBe(s)
    expect(reduce(s, { type: 'equip', uid: 't0' }).equipped.scarf).toBe('t0')
  })
})

describe('간식 샷건', () => {
  const field = (gun: 'single' | 'spread', y: number) => {
    const b = emptyField({ units: [makeUnit('dog', { attack: 100 })], gun })
    const e = spawnEnemy(b, { kind: 'blanket', element: 'fire', x: 210, y })
    e.hp = e.maxHp = e.baseHp = HUGE
    return { b, e }
  }

  test('한 번에 5발을 퍼뜨리고 한 발은 그만큼 약하다', () => {
    const { b } = field('spread', 330)
    run(b, 0.04)
    expect(b.shots).toHaveLength(5)
    expect(b.shots[0]!.damage).toBeCloseTo(100 * ITEM.spread.power)
    expect(new Set(b.shots.map((s) => s.vx.toFixed(1))).size).toBe(5)
  })

  test('가까우면 권총보다 세고, 닿지 않는 먼 적은 쏘지 않는다', () => {
    const damage = (gun: 'single' | 'spread', y: number) => {
      const { b, e } = field(gun, y)
      run(b, 0.9)
      return HUGE - e.hp
    }
    expect(damage('spread', 330)).toBeGreaterThan(damage('single', 330))
    expect(damage('spread', 50)).toBe(0)
    expect(damage('single', 50)).toBeGreaterThan(0)
  })

  test('빗나간 총알은 닿는 거리에서 사라진다', () => {
    const { b } = field('spread', 120)
    let farthest = 0
    let seen = 0
    for (let i = 0; i < 40; i++) {
      run(b, 0.04)
      seen = Math.max(seen, b.shots.length)
      for (const s of b.shots) farthest = Math.max(farthest, Math.hypot(s.x - 210, s.y - b.units[0]!.y))
    }
    expect(seen).toBe(5)
    expect(farthest).toBeGreaterThan(200)
    expect(farthest).toBeLessThanOrEqual(290)
  })

  test('멀리서 멈추는 알림 벌레에게도 닿는다', () => {
    const b = emptyField({ units: [makeUnit('dog', { attack: 100 })], gun: 'spread' })
    const bug = spawnEnemy(b, { kind: 'bug', element: 'fire', x: 60, y: 160 })
    run(b, 1)
    expect(bug.hp).toBeLessThan(bug.maxHp)
  })

  test('총알 추가 카드를 얻으면 퍼지는 수가 는다', () => {
    const { b } = field('spread', 330)
    gainSkill(b, 'dog-1')
    run(b, 0.04)
    expect(b.shots).toHaveLength(7)
  })
})
