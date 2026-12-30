import { expect, test } from 'vitest'
import { spawnEnemy } from '../../../src/core/battle/waves'
import type { BossId, StagePlan } from '../../../src/core/battle/types'
import { emptyField, makeInput, makePlan, playToEnd, run } from '../../helpers'

const bossField = (id: BossId) => {
  const b = emptyField()
  return { b, boss: spawnEnemy(b, { kind: 'blanket', element: 'fire', role: 'mainBoss', boss: id, y: 100 }) }
}
const bossPlan = (id: BossId): StagePlan => makePlan({ stage: 5, mainBoss: { id, element: 'fire' } })

test("'5분만 더'는 정확히 한 번 다시 일어난다", () => {
  const { b, boss } = bossField('five-more-minutes')
  boss.hp = 0
  const first = run(b, 0.04)
  expect(first.some((e) => e.type === 'revive')).toBe(true)
  expect(first.some((e) => e.type === 'kill')).toBe(false)
  expect(boss.hp).toBeCloseTo(boss.maxHp * 0.5, -1)
  boss.hp = 0
  const second = run(b, 0.04)
  expect(second.some((e) => e.type === 'revive')).toBe(false)
  expect(second.filter((e) => e.type === 'kill')).toHaveLength(1)
  expect(b.enemies).toHaveLength(0)
})

test("'이불 대왕'은 쓰러지면 다시 일어나지 않는다", () => {
  const { b, boss } = bossField('warm-blanket-king')
  boss.hp = 0
  run(b, 0.04)
  expect(b.enemies).toHaveLength(0)
})

test("'이불 대왕'은 6초마다 자기 속성의 먼지 뭉치 3마리를 부른다", () => {
  const { b } = bossField('warm-blanket-king')
  run(b, 18.1)
  const dust = b.enemies.filter((e) => e.kind === 'dust')
  expect(dust).toHaveLength(9)
  expect(dust.every((e) => e.element === 'fire' && e.role === 'normal')).toBe(true)
})

test("'5분만 더'는 먼지 뭉치를 부르지 않는다", () => {
  const { b } = bossField('five-more-minutes')
  run(b, 18.1)
  expect(b.enemies).toHaveLength(1)
})

test('메인 보스는 10웨이브에 한 번 나오고, 그 판의 중간 보스보다 강하다', () => {
  const { battle, events } = playToEnd(makeInput({ plan: bossPlan('five-more-minutes'), attack: 60, wallHp: 1e6 }))
  expect(battle.status).toBe('won')
  const spawns = events.filter((e) => e.type === 'spawn')
  expect(spawns.filter((e) => e.role === 'mainBoss')).toMatchObject([{ wave: 10, element: 'fire', boss: 'five-more-minutes' }])
  const b = emptyField()
  const mid = spawnEnemy(b, { kind: 'blanket', element: 'fire', role: 'midBoss' })
  const main = spawnEnemy(b, { kind: 'blanket', element: 'fire', role: 'mainBoss', boss: 'five-more-minutes' })
  expect(main.maxHp).toBeGreaterThan(mid.maxHp)
  expect(main.radius).toBeGreaterThan(mid.radius)
})

test("'이불 대왕' 판도 끝이 난다", () => {
  const { battle } = playToEnd(makeInput({ plan: bossPlan('warm-blanket-king'), attack: 60, wallHp: 1e6 }))
  expect(battle.status).toBe('won')
})
