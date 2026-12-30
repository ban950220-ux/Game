import { expect, test } from 'vitest'
import { STAR } from '../../src/data/balance'
import { goldForHours } from '../../src/core/economy'
import { buildBattleInput, reduce } from '../../src/core/game'
import { canStarUp, copiesNeeded, exchangeExtra, starUp } from '../../src/core/stars'
import { newCompanion, newGame, type CompanionState, type GameState } from '../../src/core/state'
import { makePlan } from '../helpers'

const cat = (over: Partial<CompanionState>): GameState => ({
  ...newGame(0, 1), companions: { cat: { ...newCompanion(), ...over }, owl: newCompanion() },
})

test('2성은 1명, 3성은 2명, 4성은 3명, 5성은 4명이 필요하다', () => {
  expect([1, 2, 3, 4].map(copiesNeeded)).toEqual([1, 2, 3, 4])
  for (const star of [1, 2, 3, 4]) {
    expect(canStarUp(cat({ star, copies: star - 1 }), 'cat')).toBe(false)
    const up = starUp(cat({ star, copies: star, level: 7 }), 'cat').companions.cat
    expect(up).toMatchObject({ star: star + 1, copies: 0, level: 7 })
  }
})

test('조각 10개는 같은 동료 1명으로 쓰인다', () => {
  expect(starUp(cat({ star: 1, shards: 12 }), 'cat').companions.cat).toMatchObject({ star: 2, copies: 0, shards: 2 })
  expect(canStarUp(cat({ star: 1, shards: 9 }), 'cat')).toBe(false)
})

test('같은 동료를 먼저 쓰고 모자란 만큼만 조각을 쓴다', () => {
  expect(starUp(cat({ star: 3, copies: 2, shards: 35 }), 'cat').companions.cat).toMatchObject({ star: 4, copies: 0, shards: 25 })
  expect(starUp(cat({ star: 1, copies: 1, shards: 35 }), 'cat').companions.cat).toMatchObject({ copies: 0, shards: 35 })
})

test('모자라거나 5성이거나 없는 동료면 그대로다', () => {
  for (const s of [cat({}), cat({ star: 5, copies: 9 })]) expect(starUp(s, 'cat')).toBe(s)
  const s = cat({})
  expect(starUp(s, 'mole')).toBe(s)
})

test('성이 오를 때마다 공격력이 처음의 20%씩 는다', () => {
  const attack = (star: number) =>
    buildBattleInput(cat({ star }), makePlan(), 1, { now: 0, tz: 0 }).units.find((u) => u.id === 'cat')!.attack
  expect(attack(2) / attack(1)).toBeCloseTo(1.2)
  expect(attack(5) / attack(1)).toBeCloseTo(1.8)
})

test('5성에서 남는 같은 동료와 조각은 1명에 방치 몇 시간치 골드로 바뀐다', () => {
  const s = exchangeExtra(cat({ star: 5, copies: 2, shards: 13 }), 'cat')
  expect(s.companions.cat).toMatchObject({ copies: 0, shards: 3 })
  expect(s.gold).toBe(goldForHours(s, STAR.extraHours) * 3)
  const four = cat({ star: 4, copies: 2 })
  expect(exchangeExtra(four, 'cat')).toBe(four)
})

test('연속 도전을 켜 두면 판이 끝날 때 성을 저절로 올린다', () => {
  const end = (auto: boolean) => {
    const s = cat({ star: 1, copies: 3 })
    return reduce({ ...s, settings: { ...s.settings, autoContinue: auto } }, { type: 'battle-end', stage: 1, wave: 1, won: false })
  }
  expect(end(true).companions.cat).toMatchObject({ star: 3, copies: 0 })
  expect(end(false).companions.cat).toMatchObject({ star: 1, copies: 3 })
})
