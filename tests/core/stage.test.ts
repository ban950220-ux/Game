import { expect, test } from 'vitest'
import { createRng } from '../../src/core/rng'
import { bossShards, nextMainBoss, rollStage, stageName } from '../../src/core/stage'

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

test('어려움에서는 메인 보스의 속성이 단계마다 달라진다', () => {
  const elements = Array.from({ length: 30 }, (_, i) => nextMainBoss(15 + i * 5).element)
  expect(new Set(elements).size).toBe(5)
})

test('이름: 10까지는 침실, 그 뒤는 침실 어려움', () => {
  expect(stageName(1)).toBe('침실 1-1')
  expect(stageName(10)).toBe('침실 1-10')
  expect(stageName(11)).toBe('침실 어려움 1-1')
  expect(stageName(13)).toBe('침실 어려움 1-3')
  expect(stageName(20)).toBe('침실 어려움 1-10')
  expect(stageName(21)).toBe('침실 어려움 2-1')
})

test('보스 조각은 중간 보스 1개, 메인 보스 5개', () => {
  expect([bossShards('mid'), bossShards('main')]).toEqual([1, 5])
})
