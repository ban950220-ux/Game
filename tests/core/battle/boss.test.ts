import { describe, expect, test } from 'vitest'
import { applyStatus, damageEnemy, pushBack } from '../../../src/core/battle/combat'
import { STEPS_PER_SEC } from '../../../src/core/battle/battle'
import { gainSkill } from '../../../src/core/battle/skills'
import type { Battle, BattleEvent, BossId, Enemy, StagePlan } from '../../../src/core/battle/types'
import { spawnEnemy } from '../../../src/core/battle/waves'
import { buildBattleInput } from '../../../src/core/game'
import { createRng } from '../../../src/core/rng'
import { rollStage } from '../../../src/core/stage'
import { newCompanion, newGame } from '../../../src/core/state'
import type { UnitId } from '../../../src/core/types'
import { BOSS_ACT, FIELD, GUARD } from '../../../src/data/balance'
import { BOSSES } from '../../../src/data/enemies'
import { emptyField, makeInput, makePlan, makeUnit, playToEnd, run, teamAt } from '../../helpers'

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

describe("'이따 할게'", () => {
  const { at, plates } = BOSS_ACT.later
  const spilled = (ratios: number[]) => {
    const { b, boss } = bossField('do-it-later')
    let acts = 0
    for (const ratio of ratios) {
      boss.hp = boss.maxHp * ratio
      acts += run(b, 0.1).filter((e) => e.type === 'boss-act').length
    }
    return { plates: b.enemies.filter((e) => e.kind === 'plate' && e.element === 'fire').length, acts }
  }

  test('체력이 1/4씩 줄 때마다 접시를 쏟는다', () => {
    expect(at).toEqual([0.75, 0.5, 0.25])
    expect(spilled([1, 0.76])).toEqual({ plates: 0, acts: 0 })
    expect(spilled([0.74])).toEqual({ plates, acts: 1 })
    expect(spilled([0.74, 0.6])).toEqual({ plates, acts: 1 })
    expect(spilled([0.74, 0.5, 0.2, 0.1])).toEqual({ plates: plates * 3, acts: 3 })
  })

  test('한 방에 두 선을 지나면 두 번 몫을 한꺼번에 쏟는다', () => {
    expect(spilled([0.4])).toEqual({ plates: plates * 2, acts: 1 })
  })
})

describe("'심야 배달 대왕'", () => {
  const { every, warn, dash, pace } = BOSS_ACT.rider
  const calm = every - warn - dash
  const moved = (b: ReturnType<typeof bossField>['b'], seconds: number) => {
    const from = b.enemies[0]!.y
    const events = run(b, seconds)
    return { distance: b.enemies[0]!.y - from, acts: events.filter((e) => e.type === 'boss-act').length }
  }

  test('부릉거리며 멈췄다가 확 달려든다', () => {
    const { b, boss } = bossField('night-rider')
    boss.y = 0
    expect(moved(b, calm - 0.1)).toEqual({ distance: expect.closeTo(boss.speed * (calm - 0.1), 0), acts: 0 })
    const still = moved(b, warn + 0.1)
    expect(still.acts).toBe(1)
    expect(still.distance).toBeLessThan(boss.speed * 0.2)
    expect(moved(b, dash).distance).toBeGreaterThan(boss.speed * pace * (dash - 0.1))
    expect(moved(b, calm - 0.1).distance).toBeCloseTo(boss.speed * (calm - 0.1), 0)
  })

  test('얼리면 달려들지 못한다', () => {
    const { b, boss } = bossField('night-rider')
    run(b, calm + warn)
    boss.statuses = [{ kind: 'freeze', until: b.time + dash, value: 0, unit: 'owl', element: 'water', nextTick: 0 }]
    expect(moved(b, dash - 0.1).distance).toBe(0)
  })

  test('방어선에 닿은 뒤에는 달려드는 시늉을 하지 않는다', () => {
    const { b, boss } = bossField('night-rider')
    boss.y = 352
    expect(moved(b, every * 2).acts).toBe(0)
  })
})

describe("'한 편만 더'", () => {
  const { every, heal, max } = BOSS_ACT.episode

  test('되감기로 체력을 조금 되찾고, 세 번이면 끝이다', () => {
    const { b, boss } = bossField('one-more-episode')
    boss.hp = boss.maxHp * 0.3
    const acts = run(b, every - 0.1).filter((e) => e.type === 'boss-act')
    expect(acts).toHaveLength(0)
    run(b, 0.2)
    expect(boss.hp / boss.maxHp).toBeCloseTo(0.3 + heal)
    run(b, every * 6)
    expect(max).toBe(3)
    expect(boss.hp / boss.maxHp).toBeCloseTo(0.3 + heal * max)
  })

  test('쓰러진 순간에는 되감기로 되살아나지 않는다', () => {
    const { b, boss } = bossField('one-more-episode')
    run(b, every - 1 / STEPS_PER_SEC)
    boss.hp = 0
    expect(run(b, 2 / STEPS_PER_SEC).filter((e) => e.type === 'boss-act')).toHaveLength(0)
    expect(b.enemies).not.toContain(boss)
  })

  test('다치지 않았으면 되감기를 아껴 둔다', () => {
    const { b, boss } = bossField('one-more-episode')
    run(b, every * 5)
    expect(boss.hp).toBe(boss.maxHp)
    boss.hp = boss.maxHp * 0.5
    run(b, every)
    expect(boss.hp / boss.maxHp).toBeCloseTo(0.5 + heal)
  })
})

test("'푹신한 소파 대왕'은 쿠션을 내렸다 세웠다 하고, 세운 동안 절반만 아파한다", () => {
  const { down, up } = BOSS_ACT.sofa
  const { b, boss } = bossField('cozy-sofa')
  const hurt = () => {
    const before = boss.hp
    damageEnemy(b, boss, 10, { unit: 'dog', element: null, crit: false }, [])
    return before - boss.hp
  }
  run(b, down - 0.1)
  expect(hurt()).toBeCloseTo(10)
  expect(run(b, 0.2).filter((e) => e.type === 'boss-act')).toHaveLength(1)
  expect(hurt()).toBeCloseTo(10 * GUARD)
  run(b, up)
  expect(hurt()).toBeCloseTo(10)
  run(b, down)
  expect(hurt()).toBeCloseTo(10 * GUARD)
})

test('어떤 보스가 나와도 끝이 나고, 같은 시드면 똑같이 흘러간다', () => {
  for (const id of Object.keys(BOSSES) as BossId[]) {
    const play = () => playToEnd(makeInput({ plan: bossPlan(id), attack: 60, wallHp: 1e6 }))
    const { battle, events } = play()
    expect(battle.status, id).toBe('won')
    expect(play().events, id).toEqual(events)
  }
})

test('새 동료를 섞은 어떤 팀으로도 열 보스 판이 끝난다', () => {
  const teams = [
    ['parrot', 'sparrow', 'fox', 'mole'], ['parrot', 'squirrel', 'hedgehog', 'duck'], ['duck', 'vacuum', 'squirrel', 'turtle'], ['hedgehog', 'cat', 'fox', 'parrot'],
  ] as const
  for (const id of Object.keys(BOSSES) as BossId[]) {
    for (const team of teams) {
      const units = teamAt(Object.fromEntries(['dog', ...team].map((u) => [u, 40]))).map((u) => ({ ...u, attack: 30, star: 5 }))
      const { battle, events } = playToEnd(makeInput({ plan: bossPlan(id), units, wallHp: 1e4 }))
      expect(['won', 'lost'], `${id} ${team}`).toContain(battle.status)
      expect(events.filter((e) => e.type === 'skill' && e.echo).length > 0).toBe((team as readonly string[]).includes('parrot'))
    }
  }
})

test('방어선을 계속 채우는 팀이 겨우 버티는 서재에서도 판이 끝난다', () => {
  const units = ['dog', 'mole', 'duck', 'turtle', 'raccoon'] as const
  const level = 166
  const s = { ...newGame(0, 1), dog: { attack: level, wall: level + 8, speed: 49, crit: 46 } }
  s.companions = Object.fromEntries(units.slice(1).map((id) => [id, { ...newCompanion(), level, star: 5 }]))
  s.team = units.slice(1) as typeof s.team
  s.items = [['a', 'bone-pistol'], ['b', 'check-scarf'], ['c', 'tug-rope'], ['d', 'puffy-pad']].map(([uid, kind]) => ({ uid, kind, grade: 3 })) as typeof s.items
  s.equipped = { gun: 'a', scarf: 'b', toy: 'c', pad: 'd' }
  s.plus = { gun: 5, scarf: 5, toy: 5, pad: 5 }
  for (const stage of [85, 90]) playToEnd(buildBattleInput(s, rollStage(stage, createRng(1)), 1, { now: 0, tz: 0 }))
})

const hurtBy = (b: Battle, e: Enemy, amount: number) => {
  const before = e.hp
  damageEnemy(b, e, amount, { unit: 'dog', element: null, crit: false }, [])
  return before - e.hp
}
const acts = (events: BattleEvent[]) => events.filter((e) => e.type === 'boss-act').length
const stop = (b: Battle, e: Enemy, seconds: number) => {
  e.statuses = [{ kind: 'stun', until: b.time + seconds, value: 0, unit: 'cat', element: 'electric', nextTick: 0 }]
}

describe("'작심삼일'", () => {
  const { every, rate } = BOSS_ACT.days

  test('날마다 덜 막고, 사흘이 지나면 오히려 더 아파한다', () => {
    const { b, boss } = bossField('three-days')
    run(b, 0.1)
    const days = rate.map((_, day) => {
      const lost = hurtBy(b, boss, 10)
      expect(acts(run(b, every)), `${day + 1}일째`).toBe(day < 3 ? 1 : 0)
      return lost / 10
    })
    days.forEach((d, i) => expect(d).toBeCloseTo(rate[i]!))
    expect(rate).toHaveLength(4)
    expect(rate[0]).toBeLessThan(0.5)
    expect(rate[3]).toBeGreaterThan(1)
  })

  test('화면에 들어온 때부터 날을 센다', () => {
    const { b, boss } = bossField('three-days')
    boss.y = FIELD.sightY - boss.speed * every
    run(b, every * 1.5)
    expect(hurtBy(b, boss, 10)).toBeCloseTo(10 * rate[0]!)
  })
})

describe("'잠 오는 백과사전'", () => {
  const { every, warn, nap } = BOSS_ACT.tome
  const field = (units: UnitId[] = ['dog', 'cat', 'owl']) => {
    const b = emptyField({ units: units.map((id) => makeUnit(id, { attack: 0.001 })) })
    const boss = spawnEnemy(b, { kind: 'blanket', element: 'fire', role: 'mainBoss', boss: 'sleepy-tome', y: 100 })
    return { b, boss }
  }
  const shots = (events: BattleEvent[]) => new Set(events.flatMap((e) => (e.type === 'shoot' ? [e.unit] : [])))

  test('하품을 예고하고 동료 하나를 재운다. 자는 동료만 쏘지 않는다', () => {
    const { b } = field()
    expect(acts(run(b, every - 0.1))).toBe(0)
    expect(acts(run(b, 0.2))).toBe(1)
    const target = b.units.find((u) => u.nap)!
    expect(target.id).not.toBe('dog')
    expect(shots(run(b, warn - 0.2))).toContain(target.id)
    run(b, 0.2)
    const awake = b.units.filter((u) => u !== target).map((u) => u.id)
    expect(shots(run(b, nap - 0.3))).toEqual(new Set(awake))
    run(b, 0.3)
    expect(target.nap).toBeNull()
    expect(shots(run(b, 1.5))).toContain(target.id)
  })

  test('자는 동료의 카드 스킬은 깨어날 때까지 쉰다', () => {
    const { b } = field(['dog', 'cat'])
    gainSkill(b, 'cat-1')
    run(b, every + warn + 0.1)
    const before = b.skills[0]!.cooldown
    const casts = run(b, nap - 0.4).filter((e) => e.type === 'skill')
    expect(casts).toEqual([])
    expect(b.skills[0]!.cooldown).toBe(before)
  })

  test('예고하는 사이 기절하거나 쓰러지면 하품이 끊긴다', () => {
    for (const cut of ['stun', 'kill']) {
      const { b, boss } = field()
      run(b, every + 0.1)
      expect(b.units.some((u) => u.nap)).toBe(true)
      if (cut === 'stun') stop(b, boss, 0.5)
      else boss.hp = 0
      run(b, warn)
      expect(b.units.some((u) => u.nap), cut).toBe(false)
    }
  })

  test('재울 동료가 없으면 하품하지 않는다', () => {
    const { b } = field(['dog'])
    expect(acts(run(b, every * 3))).toBe(0)
  })
})

describe("'비 온대'", () => {
  const { stopY, every, warn, power } = BOSS_ACT.rain

  test('밀치기, 묶기, 끌어모으기는 듣지 않고, 느려짐은 듣는다', () => {
    const { b, boss } = bossField('rainy-day')
    const owl = { ...makeUnit('owl'), x: 0, y: 0, cooldown: 0, nap: null }
    pushBack(boss, 50)
    expect(boss.y).toBe(100)
    applyStatus(b, boss, { kind: 'root', duration: 5 }, owl, 1)
    run(b, 1)
    expect(boss.y - 100).toBeCloseTo(boss.speed, 0)
    applyStatus(b, boss, { kind: 'slow', duration: 5, value: 0.5 }, owl, 1)
    const from = boss.y
    run(b, 1)
    expect(boss.y - from).toBeCloseTo(boss.speed / 2, 0)
  })

  test('최대 흡입으로도 끌려오지 않는다', () => {
    const b = emptyField({ units: [makeUnit('vacuum', { attack: 1, attacksPerSec: 0 })] })
    const boss = spawnEnemy(b, { kind: 'blanket', element: 'fire', role: 'mainBoss', boss: 'rainy-day', x: 200, y: 100 })
    // 가운데 유령에게로 모인다
    const [, ghost] = [240, 300].map((x) => spawnEnemy(b, { kind: 'blanket', element: 'fire', x, y: 100 }))
    gainSkill(b, 'vacuum-40')
    run(b, 0.04)
    expect(ghost!.x).toBeLessThan(300)
    expect(boss.x).toBe(200)
  })

  test('멀리 멈춰서, 떨어질 자리를 먼저 보여 주고 번개로 때린다', () => {
    const { b, boss } = bossField('rainy-day')
    boss.y = stopY
    const warned = run(b, 0.1)
    expect(acts(warned)).toBe(1)
    const aim = boss.toX!
    expect(warned.some((e) => e.type === 'wall-hit')).toBe(false)
    const hits = run(b, warn).filter((e) => e.type === 'wall-hit')
    expect(hits).toMatchObject([{ enemyId: boss.id, x: aim, damage: boss.damage * power }])
    expect(boss.y).toBe(stopY)
    expect(run(b, every * 4).filter((e) => e.type === 'wall-hit').length).toBeGreaterThanOrEqual(3)
  })

  test('예고하는 사이 기절하면 번개가 끊긴다', () => {
    const { b, boss } = bossField('rainy-day')
    boss.y = stopY
    run(b, 0.1)
    stop(b, boss, 0.2)
    expect(run(b, warn + 0.1).some((e) => e.type === 'wall-hit')).toBe(false)
  })
})

describe("'만사귀찮 대왕'", () => {
  const { at, summon, dash } = BOSS_ACT.king

  test('체력이 1/3씩 줄 때마다 방법을 바꾼다: 부르기, 이불, 달려들기', () => {
    const { b, boss } = bossField('lazy-king')
    boss.y = 0
    run(b, summon.every * 2 + 0.1)
    expect(b.enemies.filter((e) => e.role === 'normal')).toHaveLength(summon.count * 2)
    expect(hurtBy(b, boss, 10)).toBeCloseTo(10)

    boss.hp = boss.maxHp * at[0]!
    b.enemies = [boss]
    expect(acts(run(b, 0.1))).toBe(1)
    expect(hurtBy(b, boss, 10)).toBeCloseTo(10 * GUARD)
    run(b, summon.every * 2)
    expect(b.enemies).toEqual([boss])

    boss.hp = boss.maxHp * at[1]!
    boss.y = 0
    expect(acts(run(b, 0.1))).toBe(1)
    expect(hurtBy(b, boss, 10)).toBeCloseTo(10)
    const from = boss.y
    run(b, dash.every)
    expect(boss.y - from).toBeGreaterThan(boss.speed * dash.pace * (dash.dash - 0.1))
  })

  test('체력을 되찾아도 지난 방법으로 돌아가지 않는다', () => {
    const { b, boss } = bossField('lazy-king')
    boss.hp = boss.maxHp * 0.5
    run(b, 0.1)
    boss.hp = boss.maxHp
    run(b, 0.1)
    expect(hurtBy(b, boss, 10)).toBeCloseTo(10 * GUARD)
  })

  test('한 방에 두 선을 지나면 곧바로 달려든다', () => {
    const { b, boss } = bossField('lazy-king')
    boss.hp = boss.maxHp * 0.1
    expect(acts(run(b, 0.1))).toBe(1)
    expect(hurtBy(b, boss, 10)).toBeCloseTo(10)
  })
})
