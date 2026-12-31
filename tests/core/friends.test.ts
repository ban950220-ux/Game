import { expect, test } from 'vitest'
import { joinFriends, metCompanions } from '../../src/core/friends'
import { openWelcome, pullGacha } from '../../src/core/gacha'
import { reduce } from '../../src/core/game'
import { parseSave, serialize } from '../../src/core/save'
import { newCompanion, newGame, type GameState } from '../../src/core/state'
import { COMPANION_IDS } from '../../src/core/types'
import { JOINS } from '../../src/data/companions'

const NEW = JOINS.map((j) => j.id)
const game = (over: Partial<GameState> = {}, seed = 1): GameState => ({ ...newGame(0, seed), gems: 1e9, ...over })
const team = { cat: { ...newCompanion(), level: 31 }, owl: { ...newCompanion(), level: 28 }, chick: { ...newCompanion(), level: 3 } }
const win = (s: GameState, stage: number) => reduce(s, { type: 'battle-end', stage, wave: 10, won: true })

test('30, 35, 40, 45, 50스테이지를 깨면 한 마리씩 만난다', () => {
  expect(JOINS.map(({ after, id }) => ({ after, id }))).toEqual([
    { after: 30, id: 'fox' }, { after: 35, id: 'parrot' }, { after: 40, id: 'hedgehog' }, { after: 45, id: 'squirrel' }, { after: 50, id: 'duck' },
  ])
  expect([0, 29, 30, 34, 35, 49, 50, 200].map((n) => metCompanions(n).length)).toEqual([10, 10, 11, 11, 12, 14, 15, 15])
  expect(metCompanions(200)).toEqual(COMPANION_IDS)
})

test('이기면 팀에서 가장 낮은 동료와 같은 레벨의 1성으로 합류하고, 인사를 기다린다', () => {
  const s = game({ bestStage: 29, companions: team, team: ['cat', 'owl'], settings: { ...newGame(0, 1).settings, autoContinue: false } })
  const met = win(s, 30)
  expect(met.companions.fox).toEqual({ level: 28, star: 1, copies: 0, shards: expect.any(Number) })
  expect(met.greet).toEqual(['fox'])
  expect(met.team).toEqual(['cat', 'owl', 'fox'])
  const lost = reduce(s, { type: 'battle-end', stage: 30, wave: 10, won: false })
  expect(lost.companions.fox).toBeUndefined()
  // 다시 이겨도 또 오지 않는다
  const again = win(met, 30)
  expect(again.greet).toEqual(['fox'])
  expect(again.companions.fox).toMatchObject({ level: 28, copies: 0 })
})

test('인사를 하면 맨 앞의 동료부터 지워진다', () => {
  const s = game({ greet: ['fox', 'parrot'] })
  const one = reduce(s, { type: 'greeted' })
  expect(one.greet).toEqual(['parrot'])
  const none = reduce(one, { type: 'greeted' })
  expect(none.greet).toEqual([])
  expect(reduce(none, { type: 'greeted' })).toBe(none)
})

test('이미 지난 기록은 열 때 한꺼번에 합류하고, 다시 열어도 같다', () => {
  const { greet: _, ...old } = game({ bestStage: 60, companions: team, team: ['cat', 'owl'] })
  const loaded = parseSave(JSON.stringify({ ...old, version: 2 }), newGame(0, 2))
  if (!loaded.ok) throw new Error(loaded.reason)
  expect(loaded.state.greet).toEqual(NEW)
  for (const id of NEW) expect(loaded.state.companions[id]).toEqual({ ...newCompanion(), level: 28 })
  expect(loaded.state.team).toEqual(['cat', 'owl', 'fox', 'parrot'])
  const again = parseSave(serialize(reduce(loaded.state, { type: 'greeted' })), newGame(0, 3))
  expect(again.ok && again.state.greet).toEqual(NEW.slice(1))
  expect(joinFriends(loaded.state)).toBe(loaded.state)
})

test('만나지 않은 동료는 뽑기에도, 환영 택배에도, 확정에도 나오지 않는다', () => {
  const seen = new Set<string>()
  let s = game({ bestStage: 34 })
  s = joinFriends(s)
  for (let i = 0; i < 10_000; i++) {
    const r = pullGacha(s, 10)
    s = { ...r.state, items: [] }
    for (const p of r.pulls) if (p.type === 'companion' || p.type === 'shards') seen.add(p.id)
  }
  expect(seen).toContain('fox')
  expect(seen.size).toBe(11)
  for (let seed = 0; seed < 200; seed++) {
    for (const p of openWelcome(newGame(0, seed)).pulls) if (p.type === 'companion') expect(NEW).not.toContain(p.id)
  }
  const early = game({ bestStage: 34 })
  expect(reduce(early, { type: 'set-target', id: 'duck' })).toBe(early)
  expect(reduce(early, { type: 'set-target', id: 'fox' }).pity.target).toBe('fox')
})
