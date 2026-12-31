import { describe, expect, test } from 'vitest'
import { reduce, type Moment } from '../../src/core/game'
import { equippedItem } from '../../src/core/items'
import { nextGift, takeGift } from '../../src/core/milestones'
import { newGame, type GameState } from '../../src/core/state'
import { ITEMS } from '../../src/data/items'
import type { Track } from '../../src/data/milestones'

const NOON: Moment = { now: Date.parse('2027-01-02T12:00:00+09:00'), tz: -540 }
const game = (total: Partial<Record<Track, number>> = {}): GameState => {
  const s = newGame(NOON.now, 1)
  return { ...s, missions: { ...s.missions, total: { ...s.missions.total, ...total } } }
}
const check = (s: GameState, id: string, day: 'today' | 'yesterday' = 'today') => reduce(s, { type: 'check-mission', id, day, at: NOON })
const undo = (s: GameState, id: string) => reduce(s, { type: 'undo-mission', id, day: 'today', at: NOON })
const take = (s: GameState, track: Track) => reduce(s, { type: 'take-gift', track })
const gifts = (s: GameState) => s.items.filter((i) => ITEMS[i.kind].gift).map((i) => `${i.kind}:${i.grade}`)

describe('지금까지 한 횟수', () => {
  test('체크하면 늘고 되돌리면 준다. 어제 것도 센다', () => {
    let s = check(check(check(game(), 'walk'), 'walk'), 'read')
    s = check(s, 'walk', 'yesterday')
    expect(s.missions.total).toEqual({ walk: 3, workout: 0, read: 1, clean: 0, custom: 0 })
    expect(undo(s, 'walk').missions.total.walk).toBe(2)
  })

  test('받아들여지지 않은 체크는 세지 않는다', () => {
    const twice = check(check(game(), 'walk'), 'walk')
    expect(check(twice, 'walk').missions.total.walk).toBe(2)
    expect(undo(game({ walk: 5 }), 'walk').missions.total.walk).toBe(5)
  })

  test('나만의 미션은 몇 가지든 하나로 합쳐 센다', () => {
    let s = reduce(game(), { type: 'add-mission', name: '일기', rule: '', buff: 'reroll' })
    s = reduce(s, { type: 'add-mission', name: '물 마시기', rule: '', buff: 'reroll' })
    for (const m of s.missions.custom) s = check(s, m.id)
    expect(s.missions.total.custom).toBe(2)
    s = reduce(s, { type: 'remove-mission', id: s.missions.custom[0]!.id })
    expect(s.missions.total.custom).toBe(2)
  })
})

describe('선물', () => {
  test('10, 30, 100번, 그 뒤로는 50번마다 하나씩이다', () => {
    let s = game({ walk: 260 })
    const at: number[] = []
    while (nextGift(s, 'walk').left === 0) {
      at.push(nextGift(s, 'walk').at)
      s = take(s, 'walk')
    }
    expect(at).toEqual([10, 30, 100, 150, 200, 250])
    expect(nextGift(s, 'walk')).toMatchObject({ at: 300, left: 40 })
  })

  test('횟수가 모자라면 받지 못한다', () => {
    const s = game({ walk: 9 })
    expect(nextGift(s, 'walk')).toMatchObject({ at: 10, left: 1 })
    expect(takeGift(s, 'walk')).toBe(s)
  })

  test('10번은 보석 200개, 그 뒤 50번마다도 보석 200개다', () => {
    for (const track of ['walk', 'workout', 'read', 'clean', 'custom'] as const) {
      expect(take(game({ [track]: 10 }), track).gems, track).toBe(200)
      const s = game({ [track]: 150 })
      s.missions.gifts[track] = 100
      expect(take(s, track).gems, track).toBe(200)
    }
  })

  test('30번은 영웅 장비, 100번에는 그것이 전설이 된다', () => {
    const table = [
      ['walk', 'blossom-wreath'], ['workout', 'soft-dumbbell'], ['read', 'bookmark-ribbon'], ['clean', 'feather-duster'],
    ] as const
    for (const [track, kind] of table) {
      let s = take(take(game({ [track]: 100 }), track), track)
      expect(gifts(s)).toEqual([`${kind}:2`])
      const uid = s.items.at(-1)!.uid
      s = take(s, track)
      expect(gifts(s).filter((g) => g.startsWith(kind))).toEqual([`${kind}:3`])
      expect(s.items.find((i) => i.kind === kind)!.uid).toBe(uid)
    }
  })

  test('산책 100번은 황금 뼈다귀 총도 준다', () => {
    let s = game({ walk: 100 })
    for (let i = 0; i < 3; i++) s = take(s, 'walk')
    expect(gifts(s)).toEqual(['blossom-wreath:3', 'golden-bone-gun:3'])
    expect(equippedItem(reduce(s, { type: 'equip-best' }), 'gun')!.kind).toBe('golden-bone-gun')
  })

  test('나만의 미션은 30번에 보석 300개, 100번에 500개다', () => {
    const s = take(take(game({ custom: 100 }), 'custom'), 'custom')
    expect(s.gems).toBe(500)
    expect(take(s, 'custom').gems).toBe(1000)
  })

  test('받은 뒤 되돌리고 다시 해도 같은 선물을 다시 주지 않는다', () => {
    let s = check(game({ walk: 9 }), 'walk')
    s = take(s, 'walk')
    expect(s.gems).toBe(300)
    s = undo(s, 'walk')
    expect(s.missions.total.walk).toBe(9)
    expect(nextGift(s, 'walk')).toMatchObject({ at: 30, left: 21 })
    s = check(s, 'walk')
    expect(take(s, 'walk')).toBe(s)
  })
})
