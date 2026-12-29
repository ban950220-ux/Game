import { expect, test } from 'vitest'
import { elementMultiplier } from '../../src/core/element'

const beats = [
  ['water', 'fire'],
  ['fire', 'wood'],
  ['wood', 'earth'],
  ['earth', 'electric'],
  ['electric', 'water'],
] as const

test.each(beats)('%s는 %s에 강하고 반대는 약하다', (strong, weak) => {
  expect(elementMultiplier(strong, weak)).toBe(1.5)
  expect(elementMultiplier(weak, strong)).toBe(0.75)
})

test('같은 속성, 관계없는 속성, 무속성은 1배', () => {
  expect(elementMultiplier('water', 'water')).toBe(1)
  expect(elementMultiplier('water', 'wood')).toBe(1)
  expect(elementMultiplier(null, 'fire')).toBe(1)
})
