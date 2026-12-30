import { describe, expect, test } from 'vitest'
import { IDLE } from '../../src/data/balance'
import { buyIdle, idleRate } from '../../src/core/economy'
import { buildBattleInput, pendingIdle, reduce, type Moment } from '../../src/core/game'
import { activeBuffs, checkMission, dayEnd, dayKey, undoMission } from '../../src/core/missions'
import { newGame, type GameState } from '../../src/core/state'
import { makePlan } from '../helpers'

const H = 3_600_000
const KST = -540
const at = (local: string): Moment => ({ now: Date.parse(`${local}:00+09:00`), tz: KST })
const NOON = at('2027-01-02T12:00')
const today = '2027-01-02'
const game = (over: Partial<GameState> = {}): GameState => ({ ...newGame(NOON.now, 1), bestStage: 1, ...over })
const checkAll = (ids: string[], s = game()) => ids.reduce((g, id) => checkMission(g, id, 'today', today), s)

describe('하루의 경계', () => {
  test('새벽 3시 59분은 전날, 4시는 새 날이다', () => {
    const key = (t: string) => dayKey(at(t).now, KST)
    expect(key('2027-01-02T03:59')).toBe('2027-01-01')
    expect(key('2027-01-02T04:00')).toBe('2027-01-02')
    expect(key('2027-01-01T03:59')).toBe('2026-12-31')
  })

  test('하루는 다음 새벽 4시에 끝난다', () => {
    expect(dayEnd(at('2027-01-02T12:00').now, KST)).toBe(at('2027-01-03T04:00').now)
    expect(dayEnd(at('2027-01-02T03:00').now, KST)).toBe(at('2027-01-02T04:00').now)
    expect(dayEnd(at('2027-01-02T04:00').now, KST)).toBe(at('2027-01-03T04:00').now)
  })
})

describe('보석', () => {
  test('1칸에 100개, 4칸을 채우면 500개다', () => {
    expect(checkAll(['walk']).gems).toBe(100)
    expect(checkAll(['walk', 'workout', 'read']).gems).toBe(300)
    expect(checkAll(['walk', 'workout', 'read', 'clean']).gems).toBe(500)
  })

  test('5번째는 받지 않는다', () => {
    expect(checkAll(['walk', 'walk', 'workout', 'read', 'clean']).gems).toBe(500)
  })

  test('같은 미션은 2번까지다', () => {
    expect(checkAll(['walk', 'walk', 'walk']).gems).toBe(200)
  })

  test('없는 미션은 받지 않는다', () => {
    const s = game()
    expect(checkMission(s, 'sleep', 'today', today)).toBe(s)
  })

  test('되돌리면 보석도 돌아가고, 4칸 보너스도 함께 빠진다', () => {
    expect(undoMission(checkAll(['walk']), 'walk', 'today', today)).toEqual(game())
    expect(undoMission(checkAll(['walk', 'workout', 'read', 'clean']), 'read', 'today', today).gems).toBe(300)
  })

  test('이미 써서 보석이 모자라면 되돌릴 수 없다', () => {
    const spent = { ...checkAll(['walk']), gems: 50 }
    expect(undoMission(spent, 'walk', 'today', today)).toBe(spent)
  })

  test('하지 않은 미션은 되돌릴 수 없다', () => {
    const s = checkAll(['walk'])
    expect(undoMission(s, 'read', 'today', today)).toBe(s)
  })

  test('시계를 뒤로 돌려도 이미 채운 날은 다시 받을 수 없다', () => {
    let s = checkAll(['walk', 'workout', 'read', 'clean'])
    s = checkMission(s, 'walk', 'today', '2027-01-03')
    expect(s.gems).toBe(600)
    expect(checkMission(s, 'walk', 'today', today).gems).toBe(600)
  })
})

describe('어제 미션', () => {
  test('보석만 주고 그날의 효과는 없다', () => {
    const s = checkMission(game(), 'walk', 'yesterday', today)
    expect(s.gems).toBe(100)
    expect(s.missions.days['2027-01-01']).toEqual(['walk'])
    expect(activeBuffs(s, today).size).toBe(0)
  })

  test('어제 이미 채운 칸은 더 받지 않는다', () => {
    let s = game()
    for (const id of ['walk', 'workout', 'read', 'clean']) s = checkMission(s, id, 'today', '2027-01-01')
    expect(checkMission(s, 'walk', 'yesterday', today).gems).toBe(500)
  })
})

describe('그날의 효과', () => {
  const input = (...ids: string[]) => buildBattleInput(checkAll(ids), makePlan(), 1, NOON)

  test('산책은 강아지 공격력, 운동은 방어선 체력, 책읽기는 다시 뽑기를 올린다', () => {
    const plain = input()
    expect(input('walk').units[0]!.attack / plain.units[0]!.attack).toBeCloseTo(1.2)
    expect(input('walk').units[1]!.attack).toBe(plain.units[1]!.attack)
    expect(input('workout').wallHp / plain.wallHp).toBeCloseTo(1.2)
    expect([plain.rerolls, input('read').rerolls]).toEqual([2, 3])
  })

  test('같은 미션을 두 번 해도 효과는 겹치지 않는다', () => {
    expect(input('walk', 'walk').units[0]!.attack).toBe(input('walk').units[0]!.attack)
  })

  test('청소를 하면 그때부터 새벽 4시까지 방치 골드가 1.2배다', () => {
    const s = reduce({ ...game(), lastSeen: NOON.now - H }, { type: 'check-mission', id: 'clean', day: 'today', at: NOON })
    expect(s.gold).toBeCloseTo(idleRate(1) * 3600)
    expect(pendingIdle(s, at('2027-01-02T13:00'))).toBe(Math.floor(idleRate(1) * 3600 * 1.2))
    expect(pendingIdle(s, at('2027-01-03T05:00'))).toBe(Math.floor(idleRate(1) * 3600 * (16 * 1.2 + 1)))
  })

  test('어제 한 청소를 늦게 체크해도 방치 골드는 그대로다', () => {
    const s = reduce(game(), { type: 'check-mission', id: 'clean', day: 'yesterday', at: NOON })
    expect(pendingIdle(s, at('2027-01-02T13:00'))).toBe(Math.floor(idleRate(1) * 3600))
  })
})

describe('나만의 미션', () => {
  const add = (s: GameState, name: string, rule = '한 잔') =>
    reduce(s, { type: 'add-mission', name, rule, buff: 'reroll' })

  test('만들면 고른 효과가 붙고, 하루 한도는 함께 쓴다', () => {
    const s = add(game(), '  물 마시기 ')
    const mine = s.missions.custom[0]!
    expect(mine).toMatchObject({ name: '물 마시기', rule: '한 잔', buff: 'reroll', custom: true })
    const done = checkAll([mine.id, mine.id, mine.id, 'walk', 'read', 'clean'], s)
    expect(done.gems).toBe(500)
    expect(activeBuffs(done, today)).toEqual(new Set(['reroll', 'dogAttack']))
  })

  test('이름이 비면 만들지 않는다', () => {
    const s = game()
    expect(add(s, '   ')).toBe(s)
  })

  test('지워도 이미 받은 보석과 채운 칸은 그대로다', () => {
    let s = add(game(), '물 마시기')
    const { id } = s.missions.custom[0]!
    s = checkAll([id, 'walk'], s)
    s = reduce(s, { type: 'remove-mission', id })
    expect(s.missions.custom).toEqual([])
    expect(s.gems).toBe(200)
    expect(checkAll(['read', 'clean', 'workout'], s).gems).toBe(500)
    expect(add(s, '새 미션').missions.custom[0]!.id).not.toBe(id)
  })
})

test('날짜 기록은 최근 60일만 남긴다', () => {
  let s = game()
  for (let d = 0; d < 80; d++) {
    s = checkMission(s, 'walk', 'today', new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10))
  }
  const days = Object.keys(s.missions.days)
  expect(days).toHaveLength(60)
  expect(days.toSorted().at(-1)).toBe('2027-03-21')
  expect(s.gems).toBe(8000)
})

test('기록이 꽉 찬 뒤 시계를 한참 뒤로 돌려도 보석을 거듭 받을 수 없다', () => {
  let s = game()
  for (let d = 0; d < 60; d++) {
    s = checkMission(s, 'walk', 'today', new Date(Date.UTC(2027, 0, 1 + d)).toISOString().slice(0, 10))
  }
  // 남아 있는 가장 오래된 날보다 앞이면 이미 받았는지 알 수 없다
  expect(checkMission(s, 'walk', 'today', '2026-06-01')).toBe(s)
  // 남아 있는 날과 새 날은 그대로 받는다
  expect(checkMission(s, 'read', 'today', '2027-01-01').gems).toBe(s.gems + 100)
  expect(checkMission(s, 'read', 'today', '2027-06-01').gems).toBe(s.gems + 100)
})

test('보석 100개로 방치 몇 시간치를 받고, 모자라면 그대로다', () => {
  expect(buyIdle(game({ gems: 100 }))).toMatchObject({ gems: 0, gold: Math.floor(idleRate(1) * 3600 * IDLE.buyHours) })
  const poor = game({ gems: 99 })
  expect(buyIdle(poor)).toBe(poor)
})
