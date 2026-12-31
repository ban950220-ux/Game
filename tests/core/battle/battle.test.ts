import { expect, test } from 'vitest'
import { createBattle } from '../../../src/core/battle/battle'
import type { BattleInput } from '../../../src/core/battle/types'
import { spawnEnemy } from '../../../src/core/battle/waves'
import { COMBAT, DIFFICULTY, ENEMY, ENEMY_HP, MAIN_BOSS } from '../../../src/data/balance'
import { ENEMIES } from '../../../src/data/enemies'
import { PLACES } from '../../../src/data/places'
import { emptyField, HUGE, makeInput, makePlan, makeUnit, playToEnd, run } from '../../helpers'

const spawns = (input: BattleInput) => playToEnd(input).events.filter((e) => e.type === 'spawn')

test('같은 입력이면 끝난 모습까지 똑같고, 시드가 다르면 다르다', () => {
  const play = (seed: number) => playToEnd(makeInput({ seed })).battle
  expect(play(3)).toEqual(play(3))
  expect(play(3)).not.toEqual(play(4))
})

test('강한 팀은 10웨이브를 끝내고 이긴다', () => {
  const { battle } = playToEnd(makeInput({ attack: HUGE }))
  expect(battle.status).toBe('won')
  expect(battle.wave).toBe(10)
  expect(battle.wallHp).toBe(200)
})

test('공격이 없으면 방어선이 무너져 진다', () => {
  const { battle, events } = playToEnd(makeInput({ attack: 0 }))
  expect(battle.status).toBe('lost')
  expect(battle.wallHp).toBe(0)
  expect(events.at(-1)).toMatchObject({ type: 'lost' })
})

test('끝난 판은 더 움직이지 않는다', () => {
  const { battle } = playToEnd(makeInput({ attack: 0 }))
  const time = battle.time
  expect(run(battle, 1)).toEqual([])
  expect(battle.time).toBe(time)
})

test('중간 보스는 5웨이브에 한 번, 정해진 속성으로 나온다', () => {
  const plan = makePlan({ midBoss: { kind: 'ramen', element: 'electric' } })
  const mid = spawns(makeInput({ attack: HUGE, plan })).filter((e) => e.role === 'midBoss')
  expect(mid).toHaveLength(1)
  expect(mid[0]).toMatchObject({ wave: 5, kind: 'ramen', element: 'electric' })
})

test('일반 적은 그 판의 속성으로만 나온다', () => {
  const plan = makePlan({ elements: ['fire', 'wood', 'earth'], midBoss: { kind: 'dust', element: 'wood' } })
  const seen = new Set(spawns(makeInput({ attack: HUGE, plan })).map((e) => e.element))
  expect(seen).toEqual(new Set(['fire', 'wood', 'earth']))
})

test('적은 그 스테이지의 장소에 사는 것만 나온다', () => {
  for (const [stage, id] of [[4, 'bedroom'], [14, 'kitchen'], [24, 'living'], [34, 'study'], [44, 'entry'], [54, 'bedroom'], [64, 'kitchen']] as const) {
    const seen = new Set<string>()
    for (let seed = 1; seed <= 12; seed++) {
      const plan = makePlan({ stage, midBoss: { kind: PLACES[id].enemies[0]!, element: 'water' } })
      for (const e of spawns(makeInput({ seed, attack: 1e12, plan }))) seen.add(e.kind)
    }
    expect([...seen].sort(), `${stage}스테이지`).toEqual([...PLACES[id].enemies].sort())
  }
})

test('메인 보스가 없으면 10웨이브에 가장 많은 적이 몰려온다', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const { battle, events } = playToEnd(makeInput({ seed, attack: HUGE }))
    expect(battle.status).toBe('won')
    const hp = Array.from({ length: 10 }, (_, i) =>
      events.filter((e) => e.type === 'spawn' && e.role === 'normal' && e.wave === i + 1).length)
    expect(Math.max(...hp)).toBe(hp[9])
  }
})

test('마지막 웨이브는 수만 많은 것이 아니라 체력 총량도 바로 앞보다 훨씬 크다', () => {
  const total = [0, 0]
  for (let seed = 1; seed <= 20; seed++) {
    for (const e of spawns(makeInput({ seed, attack: HUGE }))) {
      if (e.wave >= 9) total[e.wave - 9]! += ENEMIES[e.kind].hp
    }
  }
  expect(total[1]! / total[0]!).toBeGreaterThan(1.5)
})

test('모두 잡으면 22초를 기다리지 않고 다음 웨이브가 온다', () => {
  // 22초씩 다 기다리면 10웨이브는 빨라도 198초에 시작한다
  expect(playToEnd(makeInput({ attack: HUGE })).battle.time).toBeLessThan(198)
})

test('적이 남아 있어도 22초가 지나면 다음 웨이브가 온다', () => {
  const b = createBattle(makeInput({ attack: 0, wallHp: 1e9 }))
  run(b, 21.9)
  expect(b.wave).toBe(1)
  run(b, 0.2)
  expect(b.wave).toBe(2)
})

test('야식 괴물은 살아 있는 동안 커지지만 2배에서 멈춘다', () => {
  const b = emptyField()
  const ramen = spawnEnemy(b, { kind: 'ramen', element: 'fire' })
  const hp = ramen.maxHp
  run(b, 10)
  expect(ramen.maxHp).toBeCloseTo(hp * 1.3)
  run(b, 110)
  expect(ramen.maxHp).toBeCloseTo(hp * 2)
  expect(ramen.hp).toBeCloseTo(hp * 2)
})

test('알림 벌레는 멀리서 멈춰 방어선을 공격한다', () => {
  const b = emptyField({ wallHp: 1000 })
  const bug = spawnEnemy(b, { kind: 'bug', element: 'fire' })
  run(b, 30)
  expect(bug.y).toBe(160)
  expect(b.wallHp).toBeLessThan(1000)
})

test('이불 유령은 방어선에 닿기 전에는 피해를 주지 않고, 닿으면 멈춰서 때린다', () => {
  const b = emptyField({ wallHp: 1000 })
  const ghost = spawnEnemy(b, { kind: 'blanket', element: 'fire', y: 300 })
  run(b, 3)
  expect(b.wallHp).toBe(1000)
  run(b, 5)
  expect(ghost.y).toBe(352)
  expect(b.wallHp).toBeLessThan(1000)
})

test('상성이 유리하면 1.5배, 불리하면 0.75배 피해를 준다', () => {
  const damage = (element: 'fire' | 'wood' | 'electric') => {
    const b = emptyField({ units: [makeUnit('owl', { attack: 1 })] })
    spawnEnemy(b, { kind: 'blanket', element, x: 200, y: 200 })
    const hit = run(b, 3).find((e) => e.type === 'hit')
    return hit?.type === 'hit' ? hit.damage : 0
  }
  expect(damage('fire')).toBe(1.5)
  expect(damage('wood')).toBe(1)
  expect(damage('electric')).toBe(0.75)
})

test('화면 위쪽에 가려져 있는 적은 들어올 때까지 쏘지 않는다', () => {
  const b = emptyField({ units: [makeUnit('dog', { attack: 1 })] })
  const e = spawnEnemy(b, { kind: 'dust', element: 'fire', x: 200, y: -30 })
  const shot = () => run(b, 0.04).some((ev) => ev.type === 'shoot')
  while (e.y < 39) expect(shot()).toBe(false)
  run(b, 0.2)
  expect(b.shots.length).toBeGreaterThan(0)
})

test('치명타는 2배 피해', () => {
  const b = emptyField({ units: [makeUnit('dog', { attack: 1, critChance: 1 })] })
  spawnEnemy(b, { kind: 'blanket', element: 'fire', x: 200, y: 200 })
  expect(run(b, 3).find((e) => e.type === 'hit')).toMatchObject({ damage: 2, crit: true })
})

test('방어선에 가장 가까운 적부터 노린다', () => {
  const b = emptyField({ units: [makeUnit('dog', { attack: 1 })] })
  spawnEnemy(b, { kind: 'blanket', element: 'fire', x: 60, y: 60 })
  const near = spawnEnemy(b, { kind: 'blanket', element: 'fire', x: 360, y: 260 })
  expect(run(b, 2).find((e) => e.type === 'hit')).toMatchObject({ enemyId: near.id })
})

test('공격 속도만큼 쏜다', () => {
  const b = emptyField({ units: [makeUnit('dog', { attack: 0, attacksPerSec: 2.5 })] })
  spawnEnemy(b, { kind: 'bug', element: 'fire', x: 200, y: 100 })
  expect(run(b, 10).filter((e) => e.type === 'shoot').length).toBeGreaterThanOrEqual(24)
  expect(run(b, 10).filter((e) => e.type === 'shoot')).toHaveLength(25)
})

test('스테이지와 웨이브가 오르면 적 체력이 는다', () => {
  const hpAt = (stage: number, wave: number) => {
    const b = emptyField({ plan: makePlan({ stage }) })
    b.wave = wave
    return spawnEnemy(b, { kind: 'dust', element: 'fire' }).maxHp
  }
  expect(hpAt(1, 1)).toBeCloseTo(DIFFICULTY * ENEMY_HP.base * ENEMY.dust.hp)
  expect(hpAt(2, 1) / hpAt(1, 1)).toBeCloseTo(ENEMY_HP.perStage)
  expect(hpAt(1, 10) / hpAt(1, 1)).toBeCloseTo(1 + 9 * ENEMY_HP.perWave)
})

test('강아지 혼자여도 판이 끝까지 진행된다', () => {
  expect(['won', 'lost']).toContain(playToEnd(makeInput({ units: ['dog'] })).battle.status)
})

test('난이도는 모든 적과 보스의 체력과 공격력에 똑같이 곱한다', () => {
  const b = emptyField()
  const dust = spawnEnemy(b, { kind: 'dust', element: 'wood' })
  expect(dust.maxHp).toBeCloseTo(DIFFICULTY * ENEMY_HP.base * ENEMY.dust.hp)
  expect(dust.damage).toBeCloseTo(DIFFICULTY * ENEMY.dust.damage * COMBAT.enemyAttackEvery)
  const boss = spawnEnemy(b, { kind: 'dust', element: 'wood', role: 'mainBoss', boss: 'five-more-minutes' })
  expect(boss.maxHp).toBeCloseTo(DIFFICULTY * ENEMY_HP.base * MAIN_BOSS.hp)
  expect(boss.damage).toBeCloseTo(dust.damage * MAIN_BOSS.damage)
})
