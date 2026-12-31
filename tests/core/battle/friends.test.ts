import { describe, expect, test } from 'vitest'
import { applyStatus, isDisabled, speedFactor } from '../../../src/core/battle/combat'
import { gainSkill } from '../../../src/core/battle/skills'
import type { Battle, EnemyKind, EnemyRole } from '../../../src/core/battle/types'
import { spawnEnemy } from '../../../src/core/battle/waves'
import type { CompanionId } from '../../../src/core/types'
import { BOSS_CONTROL, FIELD, LINK, SKILL, SPECIAL } from '../../../src/data/balance'
import { SKILLS, unlockedSkills } from '../../../src/data/companions'
import { emptyField, HUGE, makeUnit, run } from '../../helpers'

const TICK = 0.04
const put = (b: Battle, x: number, y: number, o: { kind?: EnemyKind; role?: EnemyRole } = {}) => {
  const e = spawnEnemy(b, { kind: o.kind ?? 'dust', element: 'wood', role: o.role, x, y })
  Object.assign(e, { hp: HUGE, maxHp: HUGE, baseHp: HUGE, speed: 0 })
  return e
}
const lost = (e: { hp: number }) => HUGE - e.hp
const withSkill = (id: string, units: CompanionId[] = [SKILLS[id]!.owner as CompanionId], star = 1) => {
  const b = emptyField({ units: units.map((u) => makeUnit(u, { attacksPerSec: 0, level: 40, star })), wallHp: 1000 })
  gainSkill(b, id)
  return b
}

test('새 동료 4명도 1, 10, 25, 40레벨에 카드가 하나씩 열린다', () => {
  for (const id of ['raccoon', 'gorilla', 'turtle', 'vacuum'] as const) {
    for (const [level, count] of [[1, 1], [9, 1], [10, 2], [25, 3], [39, 3], [40, 4]] as const) {
      expect(unlockedSkills(id, level), `${id} ${level}레벨`).toHaveLength(count)
    }
  }
})

describe('빨래 너구리', () => {
  test('물 튀기기: 하나를 맞히고 느리게 한다', () => {
    const b = withSkill('raccoon-1')
    const [near, far] = [put(b, 200, 200), put(b, 200, 100)]
    run(b, TICK)
    expect(lost(near)).toBeGreaterThan(0)
    expect(speedFactor(near)).toBeCloseTo(1 - SKILL.raccoon1.status.value)
    expect(lost(far)).toBe(0)
  })

  test('비눗방울: 적 셋을 잠깐 가둔다', () => {
    const b = withSkill('raccoon-10')
    const all = [200, 180, 160, 140].map((y) => put(b, 200, y))
    run(b, TICK)
    expect(all.filter(isDisabled)).toHaveLength(3)
    run(b, SKILL.raccoon10.status.duration + 0.1)
    expect(all.filter(isDisabled)).toHaveLength(0)
  })

  test('세탁 소용돌이: 웅덩이 안에 있는 동안 아프고 느려진다', () => {
    const b = withSkill('raccoon-25')
    const [inside, outside] = [put(b, 200, 200), put(b, 60, 60)]
    run(b, 1)
    expect(lost(inside)).toBeGreaterThan(0)
    expect(speedFactor(inside)).toBeCloseTo(1 - SKILL.raccoon25.slow)
    expect(speedFactor(outside)).toBe(1)
    inside.x = 380
    run(b, 1)
    expect(speedFactor(inside)).toBe(1)
  })

  test('물벼락: 모든 적을 밀어내고, 보스는 덜 밀린다', () => {
    const b = withSkill('raccoon-40')
    const [low, high, boss] = [put(b, 100, 300), put(b, 200, 200), put(b, 300, 300, { role: 'midBoss' })]
    run(b, TICK)
    const { push } = SKILL.raccoon40
    expect(low.y).toBeCloseTo(300 - push)
    expect(high.y).toBeCloseTo(200 - push)
    expect(boss.y).toBeCloseTo(300 - push * BOSS_CONTROL)
  })
})

describe('고릴라 코치', () => {
  test('아령 던지기: 하나를 세게 밀어내고, 화면 밖으로는 나가지 않는다', () => {
    const b = withSkill('gorilla-1')
    const e = put(b, 200, 300)
    run(b, TICK)
    expect(e.y).toBeCloseTo(300 - SKILL.gorilla1.push)
    e.y = 50
    run(b, SKILL.gorilla1.cooldown + 0.1)
    expect(e.y).toBe(FIELD.sightY)
  })

  test('불타는 스쿼트: 모인 적만 태운다', () => {
    const b = withSkill('gorilla-10')
    const group = [put(b, 200, 200), put(b, 210, 210)]
    const alone = put(b, 380, 60)
    run(b, TICK)
    for (const e of group) expect(e.statuses.map((s) => s.kind)).toEqual(['burn'])
    expect(alone.statuses).toEqual([])
  })

  test('한 세트 더: 팀의 카드 스킬이 더 자주 나간다', () => {
    const casts = (coach: boolean) => {
      const b = withSkill('owl-1', ['owl', 'gorilla'])
      if (coach) gainSkill(b, 'gorilla-25')
      put(b, 200, 200)
      return run(b, 400).filter((e) => e.type === 'skill' && e.skill === 'owl-1').length
    }
    expect(casts(true) / casts(false)).toBeCloseTo(1 + SKILL.gorilla25.value, 1)
  })

  test('불꽃 어퍼컷: 한 줄을 태우며 멀리 날린다', () => {
    const b = withSkill('gorilla-40')
    const unit = b.units[0]!
    const line = [put(b, unit.x, 300), put(b, unit.x, 220)]
    const aside = put(b, unit.x + 180, 220)
    run(b, TICK)
    line.forEach((e, i) => {
      expect(e.y).toBeCloseTo([300, 220][i]! - SKILL.gorilla40.push)
      expect(e.statuses.map((s) => s.kind)).toEqual(['burn'])
    })
    expect(lost(aside)).toBe(0)
  })
})

describe('거북이 러너', () => {
  test('등딱지 던지기: 가까이 모인 적 셋에게 튕긴다', () => {
    const b = withSkill('turtle-1')
    const all = [200, 180, 160, 60].map((y) => put(b, 200, y))
    run(b, TICK)
    expect(all.map((e) => lost(e) > 0)).toEqual([true, true, true, false])
  })

  test('등딱지 방패: 방어선에 보호막을 친다', () => {
    const b = withSkill('turtle-10')
    put(b, 200, 200)
    run(b, TICK)
    expect(b.shield).toBeCloseTo(1000 * SKILL.turtle10.ratio)
  })

  test('전력 질주: 방어선 앞의 적만 모두 밀어낸다', () => {
    const b = withSkill('turtle-25')
    const { depth, push } = SKILL.turtle25
    const [near, side, far] = [put(b, 100, 340), put(b, 350, 300), put(b, 200, FIELD.wallY - depth - 30)]
    run(b, TICK)
    expect(near.y).toBeCloseTo(340 - push)
    expect(side.y).toBeCloseTo(300 - push)
    expect(lost(far)).toBe(0)
  })

  test('전력 질주는 방어선 앞에 적이 올 때까지 아껴 둔다', () => {
    const b = withSkill('turtle-25')
    const e = put(b, 200, 80)
    expect(run(b, 3).filter((q) => q.type === 'skill')).toEqual([])
    e.y = 340
    expect(run(b, TICK).filter((q) => q.type === 'skill')).toHaveLength(1)
  })

  test('등딱지 요새: 잠시 방어선이 깎이지 않는다', () => {
    const b = withSkill('turtle-40')
    put(b, 200, FIELD.wallY)
    run(b, SKILL.turtle40.seconds - 0.1)
    expect(b.wallHp).toBe(1000)
    run(b, 2)
    expect(b.wallHp).toBeLessThan(1000)
  })
})

describe('로봇청소기', () => {
  test('먼지 흡입: 한 줄을 휩쓴다', () => {
    const b = withSkill('vacuum-1')
    const x = b.units[0]!.x
    const [first, behind, aside] = [put(b, x, 250), put(b, x, 100), put(b, x + 150, 200)]
    run(b, TICK)
    expect(lost(first)).toBeGreaterThan(0)
    expect(lost(behind)).toBeGreaterThan(0)
    expect(lost(aside)).toBe(0)
  })

  test('정전기 브러시: 가까운 적 셋을 기절시킨다', () => {
    const b = withSkill('vacuum-10')
    const all = [300, 280, 260, 100].map((y) => put(b, 200, y))
    run(b, TICK)
    expect(all.map(isDisabled)).toEqual([true, true, true, false])
  })

  test('꼼꼼 청소: 체력이 가장 많은 적을 여러 번 때린다', () => {
    const b = withSkill('vacuum-25')
    const [near, big] = [put(b, 200, 300), put(b, 200, 100)]
    big.hp = big.maxHp = big.baseHp = HUGE * 2
    const hits = run(b, 2).filter((e) => e.type === 'hit')
    expect(hits).toHaveLength(SKILL.vacuum25.hits)
    expect(lost(near)).toBe(0)
  })

  test('최대 흡입: 적을 한곳에 모으지만 방어선 쪽으로 끌고 오지는 않는다', () => {
    const b = withSkill('vacuum-40')
    const crowd = [put(b, 200, 200), put(b, 220, 210), put(b, 190, 205)]
    const [left, low, high] = [put(b, 60, 200), put(b, 350, 320), put(b, 200, 60)]
    run(b, TICK)
    const center = crowd[0]!
    for (const [e, x] of [[left, 60], [low, 350]] as const) expect(Math.abs(e.x - center.x)).toBeLessThan(Math.abs(x - center.x) / 2)
    expect(low.y).toBeLessThan(320)
    expect(high.y).toBe(60)
  })
})

describe('특수 스킬', () => {
  const field = (id: CompanionId, star: number, attacksPerSec = 0) =>
    emptyField({ units: [makeUnit(id, { star, attacksPerSec, attack: 100 })], wallHp: 1000 })

  test('빨래 너구리 미끌미끌 바닥: 적이 방어선을 더 느리게 때린다', () => {
    const hits = (star: number) => {
      const b = field('raccoon', star)
      put(b, 200, FIELD.wallY)
      return run(b, 60).filter((e) => e.type === 'wall-hit').length
    }
    const [star3, star5] = SPECIAL.raccoon.slip
    expect(hits(2) / hits(3)).toBeCloseTo(1 + star3, 1)
    expect(hits(2) / hits(5)).toBeCloseTo(1 + star5, 1)
    expect(star5).toBeGreaterThan(star3)
  })

  test('고릴라 코치 근성: 방어선이 절반 아래일 때만 팀 공격력이 는다', () => {
    const damage = (star: number, wall: number) => {
      const b = field('gorilla', star, 1)
      b.wallHp = 1000 * wall
      const e = put(b, 200, 200)
      run(b, 1)
      return lost(e)
    }
    const base = damage(2, 0.4)
    expect(base).toBeGreaterThan(0)
    expect(damage(3, 0.6)).toBeCloseTo(base)
    expect(damage(3, 0.4) / base).toBeCloseTo(1 + SPECIAL.gorilla.attack[0])
    expect(damage(5, 0.4) / base).toBeCloseTo(1 + SPECIAL.gorilla.attack[1])
  })

  test('거북이 러너 느려도 끝까지: 웨이브가 시작할 때마다 보호막이 생긴다', () => {
    const shield = (star: number) => {
      const b = field('turtle', star)
      Object.assign(b, { nextWaveAt: 0, queue: [] })
      const events = run(b, TICK)
      expect(events.some((e) => e.type === 'wave')).toBe(true)
      return b.shield
    }
    expect(shield(2)).toBe(0)
    expect(shield(3)).toBeCloseTo(1000 * SPECIAL.turtle.shield[0])
    expect(shield(5)).toBeCloseTo(1000 * SPECIAL.turtle.shield[1])
  })

  test('로봇청소기 먼지통 비우기: 정해진 수를 잡을 때마다 한 줄을 청소하고, 5성은 더 자주 한다', () => {
    const sweeps = (star: number, kills: number) => {
      const b = field('vacuum', star)
      // 레벨이 올라 카드를 고르느라 멈추지 않게 한다
      b.level = 99
      const tank = put(b, 200, 200)
      let count = 0
      for (let i = 0; i < kills; i++) {
        put(b, 60, 60).hp = 0
        count += run(b, TICK).filter((e) => e.type === 'special' && e.unit === 'vacuum').length
      }
      expect(lost(tank) > 0).toBe(count > 0)
      return count
    }
    const [star3, star5] = SPECIAL.vacuum.every
    expect(sweeps(2, star3)).toBe(0)
    expect(sweeps(3, star3 - 1)).toBe(0)
    expect(sweeps(3, star3 * 2)).toBe(2)
    expect(sweeps(5, star5)).toBe(1)
  })
})

describe('새 링크', () => {
  test('진흙탕: 방어선 앞의 적만 크게 느려진다', () => {
    const moved = (mud: boolean, y: number) => {
      const b = withSkill('mole-1', ['mole', 'raccoon'])
      b.skills = []
      if (mud) gainSkill(b, 'link-mud')
      const e = put(b, 200, y)
      e.speed = 10
      run(b, 1)
      return e.y - y
    }
    expect(moved(true, 60)).toBeCloseTo(moved(false, 60))
    expect(moved(true, FIELD.wallY - 60) / moved(false, FIELD.wallY - 60)).toBeCloseTo(1 - LINK.mud.slow)
  })

  test('사우나 증기: 모든 적이 잠시 피해를 더 받는다', () => {
    const b = withSkill('link-steam', ['raccoon', 'gorilla'])
    const all = [put(b, 60, 60), put(b, 350, 320)]
    run(b, TICK)
    for (const e of all) expect(e.statuses).toMatchObject([{ kind: 'mark', value: LINK.steam.status.value }])
    run(b, LINK.steam.status.duration + 0.1)
    for (const e of all) expect(e.statuses).toEqual([])
  })

  test('더 아파하는 표시가 겹치면 가장 큰 것만 듣는다', () => {
    const b = withSkill('gorilla-1', ['gorilla', 'raccoon', 'worm'])
    const e = put(b, 200, 200)
    applyStatus(b, e, { kind: 'mark', duration: 9, value: 0.1 }, b.units[2]!, 1)
    applyStatus(b, e, { kind: 'mark', duration: 9, value: 0.3 }, b.units[1]!, 1)
    run(b, TICK)
    expect(lost(e)).toBeCloseTo(10 * SKILL.gorilla1.power * 1.5 * 1.3)
  })

  test('용암 구르기: 한 줄을 넓게 태운다', () => {
    const b = withSkill('link-lava', ['gorilla', 'turtle'])
    const x = b.units[0]!.x
    const [first, beside, away] = [put(b, x, 200), put(b, x + LINK.lava.radius, 180), put(b, x + 200, 200)]
    run(b, TICK)
    expect(first.statuses.map((s) => s.kind)).toEqual(['burn'])
    expect(beside.statuses.map((s) => s.kind)).toEqual(['burn'])
    expect(away.statuses).toEqual([])
  })

  test('자석 방벽: 보호막을 치고 방어선 앞의 적을 튕겨 낸다', () => {
    const b = withSkill('link-magnet', ['turtle', 'vacuum'])
    const [near, far] = [put(b, 200, 340), put(b, 200, 60)]
    run(b, TICK)
    expect(b.shield).toBeCloseTo(1000 * LINK.magnet.shield)
    expect(near.y).toBeCloseTo(340 - LINK.magnet.push)
    expect(far.y).toBe(60)
  })

  test('과열 폭주: 아주 넓게 터진다', () => {
    const b = withSkill('link-overheat', ['vacuum', 'chick'])
    const [center, edge] = [put(b, 200, 200), put(b, 200 + LINK.overheat.radius - 5, 200)]
    run(b, TICK)
    expect(lost(center)).toBeGreaterThan(0)
    expect(lost(edge)).toBeGreaterThan(0)
    expect(LINK.overheat.radius).toBeGreaterThan(SKILL.chick40.radius)
  })
})
