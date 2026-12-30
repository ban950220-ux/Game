import { expect, test } from 'vitest'
import { simulateDays } from '../../src/sim/simulate'

const DAY = 24
const play = (over: Partial<Parameters<typeof simulateDays>[0]> = {}) =>
  simulateDays({ days: 2, missionsPerDay: 0, minutesPerDay: 20, seed: 1, ...over })

test('같은 씨앗이면 같은 결과가 나오고, 씨앗이 다르면 다른 판을 한다', () => {
  expect(play()).toEqual(play())
  expect(play({ seed: 2 }).wonMinutes).not.toEqual(play().wonMinutes)
})

test('날마다 기록이 남고 스테이지는 줄지 않는다', () => {
  const { days, battles } = play({ days: 3 })
  expect(days.map((d) => d.day)).toEqual([1, 2, 3])
  expect(days[0]!.bestStage).toBeGreaterThan(0)
  expect(days[2]!.bestStage).toBeGreaterThanOrEqual(days[1]!.bestStage)
  expect(days[2]!.longestStuckHours).toBeLessThanOrEqual(3 * DAY)
  expect(battles).toBeGreaterThan(10)
})

test('미션을 다 한 날은 보석 500개를 남김없이 쓴다', () => {
  expect(play().state.gems).toBe(0)
  const pulled = play({ missionsPerDay: 4 }).state
  expect(pulled.gems).toBe(0)
  expect(pulled.pity.count).not.toBe(play().state.pity.count)
  expect(play({ missionsPerDay: 4, spend: 'idle' }).state.pity.count).toBe(play().state.pity.count)
})
