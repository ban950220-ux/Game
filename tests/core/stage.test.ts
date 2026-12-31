import { expect, test } from 'vitest'
import { createRng } from '../../src/core/rng'
import { bossShards, newFoes, nextMainBoss, placeAt, rollStage, stageName } from '../../src/core/stage'
import { ELEMENT_IDS } from '../../src/data/elements'
import { PLACES } from '../../src/data/places'

const rng = createRng(1)
const rolls = (stage: number, n = 1000) => Array.from({ length: n }, () => rollStage(stage, rng))

test('속성은 2~3가지이고 겹치지 않으며, 다섯 속성이 모두 나온다', () => {
  const seen = new Set<string>()
  for (const p of rolls(7)) {
    expect([2, 3]).toContain(p.elements.length)
    expect(new Set(p.elements).size).toBe(p.elements.length)
    p.elements.forEach((e) => seen.add(e))
  }
  expect(seen.size).toBe(5)
})

test('중간 보스는 그 판에 나온 속성 중 하나다', () => {
  for (const p of rolls(7)) expect(p.elements).toContain(p.midBoss.element)
})

test('메인 보스는 5의 배수에서만 나오고 속성이 정해져 있다', () => {
  for (const p of rolls(5, 50)) expect(p.mainBoss).toEqual({ id: 'five-more-minutes', element: 'water' })
  for (const p of rolls(10, 50)) expect(p.mainBoss).toEqual({ id: 'warm-blanket-king', element: 'fire' })
  for (const p of rolls(7, 50)) expect(p.mainBoss).toBeNull()
})

test('다음 메인 보스를 미리 알 수 있고, 실제로 나오는 것과 같다', () => {
  expect(nextMainBoss(1)).toMatchObject({ stage: 5, id: 'five-more-minutes', element: 'water' })
  expect(nextMainBoss(5).stage).toBe(5)
  expect(nextMainBoss(6)).toMatchObject({ stage: 10, id: 'warm-blanket-king', element: 'fire' })
  for (const stage of [12, 23, 48, 101]) {
    const next = nextMainBoss(stage)
    expect(nextMainBoss(stage)).toEqual(next)
    expect(rollStage(next.stage, rng).mainBoss).toEqual({ id: next.id, element: next.element })
  }
})

test('장소는 10스테이지마다 바뀌고, 51부터 같은 순서로 어려움이 된다', () => {
  expect(placeAt(1)).toEqual({ id: 'bedroom', hard: 0, step: 1 })
  expect(placeAt(10)).toEqual({ id: 'bedroom', hard: 0, step: 10 })
  expect(placeAt(11)).toEqual({ id: 'kitchen', hard: 0, step: 1 })
  expect(placeAt(21)).toEqual({ id: 'living', hard: 0, step: 1 })
  expect(placeAt(30)).toEqual({ id: 'living', hard: 0, step: 10 })
  expect(placeAt(31)).toEqual({ id: 'study', hard: 0, step: 1 })
  expect(placeAt(40)).toEqual({ id: 'study', hard: 0, step: 10 })
  expect(placeAt(41)).toEqual({ id: 'entry', hard: 0, step: 1 })
  expect(placeAt(50)).toEqual({ id: 'entry', hard: 0, step: 10 })
  expect(placeAt(51)).toEqual({ id: 'bedroom', hard: 1, step: 1 })
  expect(placeAt(100)).toEqual({ id: 'entry', hard: 1, step: 10 })
  expect(placeAt(101)).toEqual({ id: 'bedroom', hard: 2, step: 1 })
})

test('주방부터 현관까지 정해진 보스가 정해진 속성으로 나온다', () => {
  expect(nextMainBoss(11)).toEqual({ stage: 15, id: 'do-it-later', element: 'earth' })
  expect(nextMainBoss(16)).toEqual({ stage: 20, id: 'night-rider', element: 'fire' })
  expect(nextMainBoss(21)).toEqual({ stage: 25, id: 'one-more-episode', element: 'electric' })
  expect(nextMainBoss(30)).toEqual({ stage: 30, id: 'cozy-sofa', element: 'wood' })
  expect(nextMainBoss(31)).toEqual({ stage: 35, id: 'three-days', element: 'wood' })
  expect(nextMainBoss(36)).toEqual({ stage: 40, id: 'sleepy-tome', element: 'water' })
  expect(nextMainBoss(41)).toEqual({ stage: 45, id: 'rainy-day', element: 'electric' })
  expect(nextMainBoss(50)).toEqual({ stage: 50, id: 'lazy-king', element: 'earth' })
})

test('처음 만나는 보스 열은 다섯 속성에 둘씩이다', () => {
  const elements = Array.from({ length: 10 }, (_, i) => nextMainBoss(5 + i * 5).element)
  for (const e of ELEMENT_IDS) expect(elements.filter((x) => x === e), e).toHaveLength(2)
})

test('어려움에서는 그 장소의 보스가 나오고, 속성만 단계마다 달라진다', () => {
  const bosses = Array.from({ length: 40 }, (_, i) => nextMainBoss(55 + i * 5))
  const order = Array.from({ length: 10 }, (_, i) => nextMainBoss(5 + i * 5).id)
  expect(new Set(order).size).toBe(10)
  bosses.forEach((b, i) => expect(b.id).toBe(order[i % order.length]))
  expect(new Set(bosses.map((b) => b.element)).size).toBe(5)
})

test('중간 보스는 그 장소에 나오는 적이다', () => {
  for (const [stage, id] of [[3, 'bedroom'], [13, 'kitchen'], [23, 'living'], [33, 'study'], [43, 'entry'], [63, 'kitchen']] as const) {
    const kinds = new Set(rolls(stage, 500).map((p) => p.midBoss.kind))
    expect([...kinds].sort()).toEqual([...PLACES[id].enemies].sort())
  }
})

test('이름: 침실부터 현관까지 지나면 침실 어려움', () => {
  expect(stageName(1)).toBe('침실 1-1')
  expect(stageName(10)).toBe('침실 1-10')
  expect(stageName(11)).toBe('주방 2-1')
  expect(stageName(30)).toBe('거실 3-10')
  expect(stageName(31)).toBe('서재 4-1')
  expect(stageName(50)).toBe('현관 5-10')
  expect(stageName(51)).toBe('침실 어려움 1-1')
  expect(stageName(61)).toBe('주방 어려움 1-1')
  expect(stageName(100)).toBe('현관 어려움 1-10')
  expect(stageName(101)).toBe('침실 어려움 2-1')
})

test('보스 조각은 중간 보스 1개, 메인 보스 5개', () => {
  expect([bossShards('mid'), bossShards('main')]).toEqual([1, 5])
})

test('새 장소에 처음 온 스테이지에서만 새로 나올 적을 알려 준다', () => {
  expect(newFoes(11)).toEqual(['dishes', 'delivery'])
  expect(newFoes(21)).toEqual(['potato', 'remote'])
  expect(newFoes(31)).toEqual(['paper', 'dozy'])
  expect(newFoes(41)).toEqual(['shoe', 'umbrella'])
  for (const stage of [1, 12, 20, 40, 51, 81]) expect(newFoes(stage), `${stage}스테이지`).toEqual([])
})
