import { expect, test } from 'vitest'
import { createStepper } from '../../src/app/loop'

const frames = (count: number, ms: number, speed: number) => {
  const s = createStepper()
  let steps = 0
  for (let i = 0; i < count; i++) steps += s.advance(ms, speed)
  return steps
}

test('1초에 30칸, 2배속이면 60칸', () => {
  expect(frames(60, 1000 / 60, 1)).toBeCloseTo(30, -0.5)
  expect(frames(60, 1000 / 60, 2)).toBeCloseTo(60, -0.5)
})

test('화면이 느리거나 빨라도 진행 속도는 같다', () => {
  expect(Math.abs(frames(120, 1000 / 120, 1) - frames(20, 50, 1))).toBeLessThanOrEqual(1)
})

test('화면을 오래 비웠다 돌아와도 한꺼번에 감기지 않는다', () => {
  const s = createStepper()
  expect(s.advance(10 * 60 * 1000, 2)).toBeLessThanOrEqual(4)
  expect(s.advance(1000 / 60, 1)).toBeLessThanOrEqual(1)
})

test('다음 칸까지 얼마나 왔는지 0과 1 사이로 알려준다', () => {
  const s = createStepper()
  s.advance(1000 / 60, 1)
  expect(s.fraction).toBeCloseTo(0.5)
})
