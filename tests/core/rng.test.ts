import { expect, test } from 'vitest'
import { createRng } from '../../src/core/rng'

const take = (seed: number, n: number) => {
  const r = createRng(seed)
  return Array.from({ length: n }, () => r.next())
}

test('같은 시드는 같은 수열, 다른 시드는 다른 수열', () => {
  expect(take(7, 5)).toEqual(take(7, 5))
  expect(take(7, 5)).not.toEqual(take(8, 5))
})

test('0 이상 1 미만이고 한쪽으로 쏠리지 않는다', () => {
  const xs = take(1, 10_000)
  expect(Math.min(...xs)).toBeGreaterThanOrEqual(0)
  expect(Math.max(...xs)).toBeLessThan(1)
  expect(xs.reduce((a, b) => a + b) / xs.length).toBeCloseTo(0.5, 1)
})

test('state를 저장했다가 이어 쓰면 같은 수열이 이어진다', () => {
  const a = createRng(3)
  a.next()
  const b = createRng(0)
  b.state = a.state
  expect(b.next()).toBe(a.next())
})

test('int는 0부터 n-1까지 모두 나온다', () => {
  const r = createRng(2)
  expect(new Set(Array.from({ length: 300 }, () => r.int(4)))).toEqual(new Set([0, 1, 2, 3]))
})

test('weighted는 가중치 비율대로 나오고 0은 나오지 않는다', () => {
  const r = createRng(5)
  const n = { a: 0, b: 0, c: 0 }
  for (let i = 0; i < 10_000; i++) n[r.weighted([['a', 1], ['b', 3], ['c', 0]] as const)]++
  expect(n.a / 10_000).toBeCloseTo(0.25, 1)
  expect(n.b / 10_000).toBeCloseTo(0.75, 1)
  expect(n.c).toBe(0)
})
