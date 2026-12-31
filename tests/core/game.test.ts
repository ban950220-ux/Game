import { expect, test } from 'vitest'
import { idleRate, stageReward, upgradeCost } from '../../src/core/economy'
import { buildBattleInput, pendingIdle, reduce, type Action } from '../../src/core/game'
import { newGame, type GameState } from '../../src/core/state'
import { makePlan } from '../helpers'

const H = 3_600_000
const at = (bestStage: number, over: Partial<GameState> = {}): GameState => ({ ...newGame(0, 1), bestStage, ...over })
const manual = (s: GameState): GameState => ({ ...s, settings: { ...s.settings, autoContinue: false } })
const won = (stage: number): Action => ({ type: 'battle-end', stage, wave: 10, won: true })
const lost = (stage: number, wave: number): Action => ({ type: 'battle-end', stage, wave, won: false })
const input = (s: GameState) => buildBattleInput(s, makePlan(), 1, { now: 0, tz: 0 })
const unit = (s: GameState, id: string) => input(s).units.find((u) => u.id === id)!

test('이기면 최고 스테이지가 오르고 보상을 받는다', () => {
  const s = reduce(manual(at(3)), won(4))
  expect(s.bestStage).toBe(4)
  expect(s.gold).toBe(stageReward(4, 10, true))
})

test('이미 깬 스테이지를 이겨도 최고 기록은 내려가지 않는다', () => {
  expect(reduce(manual(at(9)), won(4)).bestStage).toBe(9)
})

test('지면 골드만 받는다', () => {
  const s = reduce(manual(at(3)), lost(4, 6))
  expect(s.bestStage).toBe(3)
  expect(s.gold).toBe(stageReward(4, 6, false))
})

test('연속 도전을 켜면 판이 끝날 때 골드로 자동 강화한다', () => {
  const s = reduce(at(30), lost(31, 9))
  expect(s.dog.attack).toBeGreaterThan(1)
  expect(s.gold).toBeLessThan(upgradeCost({ kind: 'dog', stat: 'attack' }, s.dog.attack))
})

test('방치 골드는 받은 시각까지만 계산하고 두 번 주지 않는다', () => {
  const s = at(5)
  const now = { now: 8 * H, tz: 0 }
  expect(pendingIdle(s, now)).toBe(Math.floor(idleRate(5) * 28800))
  const got = reduce(s, { type: 'collect-idle', at: now })
  expect(Math.floor(got.gold)).toBe(pendingIdle(s, now))
  expect(pendingIdle(got, now)).toBe(0)
  expect(reduce(got, { type: 'collect-idle', at: now }).gold).toBe(got.gold)
})

test('조금씩 자주 받아도 한꺼번에 받은 것과 같다', () => {
  let s = at(0)
  for (let t = 100; t <= 60_000; t += 100) s = reduce(s, { type: 'collect-idle', at: { now: t, tz: 0 } })
  expect(s.gold).toBeCloseTo(idleRate(0) * 60)
})

test('시계가 뒤로 가도 골드가 줄지 않고, 그 시각부터 다시 쌓인다', () => {
  const s = reduce(at(5, { gold: 50, lastSeen: 10 * H }), { type: 'collect-idle', at: { now: 2 * H, tz: 0 } })
  expect(s.gold).toBe(50)
  expect(pendingIdle(s, { now: 3 * H, tz: 0 })).toBe(Math.floor(idleRate(5) * 3600))
})

test('설정은 바꾼 것만 바뀐다', () => {
  const s = reduce(at(0), { type: 'set', settings: { speed: 2 } })
  expect(s.settings).toEqual({ ...at(0).settings, speed: 2 })
})

test('강화한 만큼 전투 능력치가 오른다', () => {
  const s = at(0, { dog: { attack: 10, speed: 3, crit: 5, wall: 2 } })
  expect(unit(s, 'dog').attack).toBeCloseTo(unit(at(0), 'dog').attack * 1.1 ** 9)
  expect(unit(s, 'dog').attacksPerSec).toBeGreaterThan(unit(at(0), 'dog').attacksPerSec)
  expect(unit(s, 'dog').critChance).toBeCloseTo(0.09)
  expect(input(s).wallHp).toBeCloseTo(input(at(0)).wallHp * 1.1)
})

test('강아지는 공격력 단계로, 동료는 레벨로 스킬이 열린다', () => {
  const s = at(0, { dog: { attack: 10, speed: 1, crit: 1, wall: 1 } })
  s.companions.cat!.level = 25
  expect(unit(s, 'dog').skills).toEqual(['dog-1', 'dog-bullet', 'dog-10'])
  expect(unit(s, 'cat').skills).toEqual(['cat-1', 'cat-10', 'cat-25'])
  expect(unit(s, 'owl').skills).toEqual(['owl-1'])
})

test('팀에 넣은 동료만 출전한다', () => {
  expect(input(at(0, { team: ['owl'] })).units.map((u) => u.id)).toEqual(['dog', 'owl'])
})

test('보스가 있는 스테이지를 이기면 가진 동료의 조각을 받고, 지면 받지 않는다', () => {
  const shards = (s: GameState) => Object.values(s.companions).reduce((n, c) => n + c.shards, 0)
  expect(shards(reduce(manual(at(3)), won(4)))).toBe(1)
  expect(shards(reduce(manual(at(4)), won(5)))).toBe(6)
  expect(shards(reduce(manual(at(4)), lost(5, 10)))).toBe(0)
})

test('만사귀찮 대왕을 처음 이기면 산책을 나갈 때가 되고, 한 번만 그렇다', () => {
  const king = 50
  expect(reduce(at(48), won(49)).walk).toBe('not-yet')
  expect(reduce(at(49), lost(king, 10)).walk).toBe('not-yet')
  const s = reduce(at(49), won(king))
  expect(s.walk).toBe('leaving')
  const back = reduce(s, { type: 'walk-home' })
  expect(back.walk).toBe('done')
  expect(reduce(back, won(king)).walk).toBe('done')
  expect(reduce(back, { type: 'walk-home' })).toBe(back)
})

test('2차에서 50스테이지를 이미 넘은 기록은 다음에 대왕을 이길 때 산책을 나간다', () => {
  const s = reduce(at(64), won(65))
  expect(s.walk).toBe('not-yet')
  expect(reduce(at(99), won(100)).walk).toBe('leaving')
})
