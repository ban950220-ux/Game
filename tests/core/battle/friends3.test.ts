import { describe, expect, test } from 'vitest'
import { pickCard } from '../../../src/core/battle/cards'
import { isDisabled } from '../../../src/core/battle/combat'
import { gainSkill } from '../../../src/core/battle/skills'
import { mend } from '../../../src/core/battle/tricks'
import type { Battle, BattleEvent, EnemyKind, EnemyRole } from '../../../src/core/battle/types'
import { spawnEnemy } from '../../../src/core/battle/waves'
import type { CompanionId, UnitId } from '../../../src/core/types'
import { ACORNS, BOSS_CONTROL, CARD, EMBER, FIELD, LINK, SKILL, SPECIAL, UNIT } from '../../../src/data/balance'
import { SKILLS, unlockedSkills } from '../../../src/data/companions'
import { emptyField, HUGE, makeUnit, run } from '../../helpers'

const TICK = 0.04
const put = (b: Battle, x: number, y: number, o: { kind?: EnemyKind; role?: EnemyRole; hp?: number } = {}) => {
  const e = spawnEnemy(b, { kind: o.kind ?? 'dust', element: 'wood', role: o.role, x, y })
  const hp = o.hp ?? HUGE
  return Object.assign(e, { hp, maxHp: hp, baseHp: hp, speed: 0, damage: 0 })
}
const lost = (e: { hp: number }) => HUGE - e.hp
const field = (units: UnitId[], { star = 1, wallHp = 1000 } = {}) =>
  emptyField({ units: units.map((u) => makeUnit(u, { attacksPerSec: 0, level: 40, star })), wallHp })
const withSkill = (id: string, units: UnitId[] = [SKILLS[id]!.owner], o = {}) => {
  const b = field(units, o)
  gainSkill(b, id)
  return b
}
const hits = (events: BattleEvent[], id: number) => events.filter((e) => e.type === 'hit' && e.enemyId === id && !e.blocked).length
const casts = (events: BattleEvent[], id: string) => events.filter((e) => e.type === 'skill' && e.skill === id).length
/** 방어선 앞에 붙어서 1초에 한 번 때리는 적 */
const atWall = (b: Battle, damage: number, x = 200) => Object.assign(put(b, x, FIELD.wallY), { damage })

test('새 동료 5명도 1, 10, 25, 40레벨에 카드가 하나씩 열린다', () => {
  for (const id of ['fox', 'parrot', 'hedgehog', 'squirrel', 'duck'] as const) {
    for (const [level, count] of [[1, 1], [9, 1], [10, 2], [25, 3], [39, 3], [40, 4]] as const) {
      expect(unlockedSkills(id, level), `${id} ${level}레벨`).toHaveLength(count)
    }
  }
})

describe('모닥불 여우', () => {
  test('불씨 붙이기: 적 셋에 붙고, 정해진 시간 뒤에 둘레까지 터진다', () => {
    const b = withSkill('fox-1')
    const all = [200, 180, 160, 140].map((y) => put(b, 200, y))
    const near = put(b, 200 + EMBER.radius, 60)
    all[2]!.x = near.x
    all[2]!.y = near.y + 10
    run(b, TICK)
    expect(b.enemies.filter((e) => e.statuses.some((s) => s.kind === 'ember'))).toHaveLength(3)
    const before = lost(all[0]!)
    b.skills = []
    run(b, EMBER.delay - 0.1)
    expect(lost(all[0]!)).toBe(before)
    const events = run(b, 0.2)
    expect(events.filter((e) => e.type === 'pop' && e.what === 'ember')).toHaveLength(3)
    expect(lost(all[0]!)).toBeGreaterThan(before)
    expect(b.enemies.every((e) => e.statuses.length === 0)).toBe(true)
  })

  test('먼저 쓰러져도 그 자리에서 터진다', () => {
    const b = withSkill('fox-1')
    const weak = put(b, 200, 250)
    const beside = [put(b, 200 + EMBER.radius * 0.8, 250)]
    run(b, TICK)
    b.skills = []
    beside[0]!.statuses = []
    const before = lost(beside[0]!)
    weak.hp = 0
    run(b, TICK)
    expect(lost(beside[0]!)).toBeGreaterThan(before)
  })

  test('겹쳐 붙이면 피해가 더해지고, 터지는 때는 늦춰지지 않는다', () => {
    const once = withSkill('fox-1')
    const twice = withSkill('fox-1')
    for (const b of [once, twice]) put(b, 200, 200)
    run(once, TICK)
    run(twice, 1)
    twice.skills[0]!.cooldown = 0
    run(twice, TICK)
    const ember = (b: Battle) => b.enemies[0]!.statuses.find((s) => s.kind === 'ember')!
    expect(ember(twice).value).toBeCloseTo(ember(once).value * 2)
    expect(ember(twice).until).toBeCloseTo(ember(once).until)
  })

  test('옮겨붙은 불씨는 다시 옮겨붙지 않아서, 5성이어도 피해가 끝없이 커지지 않는다', () => {
    const b = withSkill('fox-1', ['fox'], { star: 5 })
    const all = [put(b, 120, 200), put(b, 200, 200), put(b, 280, 200)]
    const total = () => all.reduce((sum, e) => sum + lost(e), 0)
    const span = SKILL.fox1.cooldown * 5
    run(b, span)
    const first = total()
    run(b, span * 4)
    const before = total()
    run(b, span)
    expect((total() - before) / first).toBeLessThan(1.3)
  })

  test('꼬리 불티: 방어선 앞의 적에게만 붙인다', () => {
    const b = withSkill('fox-10')
    const [near, far] = [put(b, 200, FIELD.wallY - 20), put(b, 200, 100)]
    run(b, TICK)
    expect(near.statuses.map((s) => s.kind)).toEqual(['ember'])
    expect(far.statuses).toEqual([])
  })

  test('부채질: 남은 불씨를 바로 모두 터뜨리고, 불씨가 없으면 기다린다', () => {
    const b = withSkill('fox-25')
    const all = [put(b, 60, 200), put(b, 340, 100)]
    expect(casts(run(b, 1), 'fox-25')).toBe(0)
    gainSkill(b, 'fox-1')
    const events = run(b, 2 * TICK)
    expect(casts(events, 'fox-25')).toBe(1)
    expect(events.filter((e) => e.type === 'pop')).toHaveLength(2)
    for (const e of all) expect(e.statuses).toEqual([])
  })

  test('캠프파이어: 넓은 자리를 오래 태운다', () => {
    const b = withSkill('fox-40')
    const e = put(b, 200, 200)
    run(b, SKILL.fox40.duration - 0.5)
    const early = lost(e)
    expect(early).toBeGreaterThan(0)
    expect(b.zones).toHaveLength(1)
  })

  test('3성 잔불: 터지면 옆으로 옮겨붙고, 옮겨붙은 것은 다시 옮겨붙지 않는다', () => {
    const spread = (star: number) => {
      const b = withSkill('fox-1', ['fox'], { star })
      const first = put(b, 200, 210)
      for (const x of [90, 310]) put(b, x, 200)
      for (const x of [60, 340]) put(b, x, 90)
      run(b, TICK)
      for (const e of b.enemies) if (e !== first) e.statuses = []
      b.skills = []
      const events = run(b, EMBER.delay * 4)
      return events.filter((e) => e.type === 'pop').length
    }
    expect(spread(1)).toBe(1)
    expect(spread(3)).toBe(1 + SPECIAL.fox.spread[0])
    expect(spread(5)).toBe(1 + SPECIAL.fox.spread[1])
  })
})

describe('선인장 고슴도치', () => {
  test('가시 쏘기: 부채꼴 안의 적만 맞는다', () => {
    const b = withSkill('hedgehog-1')
    const { x } = b.units[0]!
    const inside = [put(b, x, 260), put(b, x + 20, 200)]
    const outside = [put(b, x + 250, 260), put(b, x, FIELD.unitY - SKILL.hedgehog1.radius - 40)]
    run(b, TICK)
    for (const e of inside) expect(lost(e)).toBeGreaterThan(0)
    for (const e of outside) expect(lost(e)).toBe(0)
  })

  test('웅크리기: 그동안 방어선을 때린 적만 되맞는다', () => {
    const b = withSkill('hedgehog-10')
    const [biter, far] = [atWall(b, 1), put(b, 200, 200)]
    run(b, TICK)
    b.skills = []
    run(b, SKILL.hedgehog10.seconds)
    const hurt = lost(biter)
    expect(hurt).toBeGreaterThan(0)
    expect(lost(far)).toBe(0)
    run(b, 5)
    expect(lost(biter)).toBe(hurt)
  })

  test('웅크리기를 앵무새가 약하게 따라 해도 먼저 쓴 것이 약해지지 않는다', () => {
    const taken = (units: UnitId[]) => {
      const b = withSkill('hedgehog-10', units)
      if (units.includes('parrot')) gainSkill(b, 'parrot-10')
      const e = atWall(b, 1)
      const events = run(b, SKILL.hedgehog10.seconds)
      if (units.includes('parrot')) expect(casts(events, 'hedgehog-10')).toBeGreaterThan(1)
      return lost(e)
    }
    expect(taken(['hedgehog', 'parrot'])).toBeGreaterThanOrEqual(taken(['hedgehog']))
  })

  test('데굴데굴: 한 줄을 갔다가 돌아오며 두 번 맞힌다', () => {
    const b = withSkill('hedgehog-25')
    const e = put(b, b.units[0]!.x, 200)
    const events = run(b, SKILL.hedgehog25.every + 0.2)
    expect(hits(events, e.id)).toBe(2)
    expect(hits(run(b, 2), e.id)).toBe(0)
  })

  test('가시 폭발: 받은 피해가 클수록 세고, 쓰면 비워진다', () => {
    const blast = (taken: number) => {
      const b = withSkill('hedgehog-40')
      b.taken = taken
      const e = put(b, 200, 200)
      run(b, TICK)
      expect(b.taken).toBe(0)
      return lost(e)
    }
    expect(blast(300)).toBeGreaterThan(blast(0) * 1.5)
    // 끝없이 세지지는 않는다
    expect(blast(1e9)).toBeCloseTo(blast(1000 * SKILL.hedgehog40.soak.max))
    const b = field(['hedgehog'])
    atWall(b, 5)
    run(b, 3.5)
    expect(b.taken).toBeGreaterThan(9)
  })

  test('3성 까칠함: 방어선을 때리는 적이 늘 조금 다치고, 5성은 두 배다', () => {
    const hurt = (star: number) => {
      const b = field(['hedgehog'], { star })
      const e = atWall(b, 1)
      run(b, 5)
      return lost(e)
    }
    expect(hurt(2)).toBe(0)
    expect(hurt(3)).toBeGreaterThan(0)
    expect(hurt(5)).toBeCloseTo(hurt(3) * 2)
  })
})

describe('도토리 다람쥐', () => {
  test('도토리 던지기: 던질 때마다 하나 모으고, 최대가 있다', () => {
    const b = withSkill('squirrel-1')
    put(b, 200, 200)
    run(b, TICK)
    expect(b.acorns).toBe(1)
    run(b, SKILL.squirrel1.cooldown * 40)
    expect(b.acorns).toBe(ACORNS.max)
  })

  test('도토리 와르르: 모은 수만큼 맞히고 비우며, 모자라면 기다린다', () => {
    const b = withSkill('squirrel-10')
    put(b, 200, 200)
    b.acorns = SKILL.squirrel10.min - 1
    expect(casts(run(b, 1), 'squirrel-10')).toBe(0)
    b.acorns = 7
    const events = run(b, TICK)
    expect(events.filter((e) => e.type === 'hit')).toHaveLength(7)
    expect(b.acorns).toBe(0)
  })

  test('숨겨 둔 도토리: 밟을 때 한 번만 터진다', () => {
    const b = withSkill('squirrel-25')
    const walker = put(b, 200, 60)
    run(b, TICK)
    b.skills = []
    expect(b.traps).toHaveLength(SKILL.squirrel25.count)
    expect(lost(walker)).toBe(0)
    Object.assign(walker, { x: b.traps[0]!.x, y: b.traps[0]!.y })
    const events = run(b, 1)
    expect(events.filter((e) => e.type === 'pop' && e.what === 'trap')).toHaveLength(1)
    expect(hits(events, walker.id)).toBe(1)
    expect(b.traps).toHaveLength(SKILL.squirrel25.count - 1)
  })

  test('덫은 정해진 수를 넘지 않는다', () => {
    const b = withSkill('squirrel-25')
    put(b, 200, 60)
    run(b, SKILL.squirrel25.cooldown * 6)
    expect(b.traps.length).toBeLessThanOrEqual(SKILL.squirrel25.max)
  })

  test('참나무 쿵: 모은 만큼 세지만 비우지 않는다', () => {
    const blow = (acorns: number) => {
      const b = withSkill('squirrel-40')
      b.acorns = acorns
      const e = put(b, 200, 200)
      run(b, TICK)
      expect(b.acorns).toBe(acorns)
      return lost(e)
    }
    expect(blow(10)).toBeCloseTo(blow(0) * (1 + 10 * SKILL.squirrel40.perAcorn))
  })

  test('3성 겨울 준비: 웨이브마다 도토리를 모은다', () => {
    const stored = (star: number) => {
      const b = field(['squirrel'], { star })
      Object.assign(b, { wave: 3, nextWaveAt: 0 })
      run(b, TICK)
      return b.acorns
    }
    expect([1, 3, 5].map(stored)).toEqual([0, ...SPECIAL.squirrel.acorns])
  })
})

describe('목욕 오리', () => {
  const hurt = (b: Battle) => { b.wallHp = b.wallMaxHp / 2; return b.wallHp }

  test('물총: 하나를 맞히고 방어선을 조금 채운다', () => {
    const b = withSkill('duck-1')
    const from = hurt(b)
    const e = put(b, 200, 200)
    run(b, TICK)
    expect(lost(e)).toBeGreaterThan(0)
    expect(b.wallHp - from).toBeCloseTo(1000 * SKILL.duck1.healPerHit)
  })

  test('물수제비: 맞힌 적의 수만큼 채운다', () => {
    const gain = (foes: number) => {
      const b = withSkill('duck-25')
      const from = hurt(b)
      for (let i = 0; i < foes; i++) put(b, 100 + i * 50, 200)
      run(b, TICK)
      return b.wallHp - from
    }
    expect(gain(2)).toBeCloseTo(gain(1) * 2)
    expect(gain(6)).toBeCloseTo(gain(1) * SKILL.duck25.count)
  })

  test('거품 목욕: 몇 초에 걸쳐 채우고, 다 차 있으면 쓰지 않는다', () => {
    const b = withSkill('duck-10')
    put(b, 200, 200)
    expect(casts(run(b, 1), 'duck-10')).toBe(0)
    const from = hurt(b)
    run(b, SKILL.duck10.seconds / 2)
    expect(b.wallHp - from).toBeCloseTo(500 * SKILL.duck10.ratio, -1)
    b.skills = []
    run(b, SKILL.duck10.seconds)
    expect(b.wallHp - from).toBeCloseTo(1000 * SKILL.duck10.ratio)
  })

  test('온천: 크게 채우고 잠시 팀이 빨라진다', () => {
    const b = emptyField({ units: [makeUnit('duck', { attacksPerSec: 0, level: 40 }), makeUnit('dog', { attacksPerSec: 10 })], wallHp: 1000 })
    const from = hurt(b)
    put(b, 200, 200)
    const shots = (events: BattleEvent[]) => events.filter((e) => e.type === 'shoot').length
    const usual = shots(run(b, 5))
    gainSkill(b, 'duck-40')
    const quick = shots(run(b, 5))
    expect(b.wallHp - from).toBeCloseTo(1000 * SKILL.duck40.ratio)
    expect(quick / usual).toBeCloseTo(1 + SKILL.duck40.boost.value, 1)
  })

  test('3성 뽀송뽀송: 카드의 수리와 두더지까지 모든 회복이 커지고, 최대 체력은 넘지 않는다', () => {
    const repaired = (star: number) => {
      const b = field(['duck'], { star })
      const from = hurt(b)
      b.status = 'choosing'
      b.offers = [{ kind: 'filler', id: 'repair', name: '', desc: '', owner: null, tag: 'defense', rank: 1 }]
      pickCard(b, 0)
      return b.wallHp - from
    }
    const more = 1 + SPECIAL.duck.more[0]
    expect(repaired(1)).toBeCloseTo(1000 * CARD.repair)
    expect(repaired(3)).toBeCloseTo(1000 * CARD.repair * more)
    const b = emptyField({ units: [makeUnit('duck', { star: 3, attacksPerSec: 0 }), makeUnit('mole', { star: 3, attacksPerSec: 0 })], wallHp: 1000 })
    const from = hurt(b)
    run(b, SPECIAL.mole.every + 0.1)
    expect(b.wallHp - from).toBeCloseTo(1000 * SPECIAL.mole.heal[0] * more)
    mend(b, 1e9)
    expect(b.wallHp).toBe(1000)
  })
})

describe('라디오 앵무새', () => {
  test('찌릿 전파: 하나에서 둘로 번진다', () => {
    const b = withSkill('parrot-1')
    const all = [200, 180, 160, 140].map((y) => put(b, 200, y))
    run(b, TICK)
    expect(all.map((e) => lost(e) > 0)).toEqual([true, true, true, false])
  })

  test('따라 하기: 마지막에 나간 동료 스킬을 약하게 한 번 더 쓰고, 없으면 기다린다', () => {
    const b = withSkill('parrot-10', ['parrot', 'cat'])
    const e = put(b, 200, 200)
    expect(casts(run(b, 1), 'parrot-10')).toBe(0)
    gainSkill(b, 'cat-1')
    const first = run(b, TICK)
    const once = lost(e)
    expect(casts(first, 'cat-1')).toBe(1)
    const events = run(b, 1)
    expect(casts(events, 'parrot-10')).toBe(1)
    expect(casts(events, 'cat-1')).toBe(1)
    expect(lost(e) - once).toBeCloseTo(once * SKILL.parrot10.power)
  })

  test('강아지의 스킬과 앵무새의 따라 하기는 따라 하지 않는다', () => {
    const b = withSkill('parrot-10', ['parrot', 'dog'])
    gainSkill(b, 'dog-40')
    gainSkill(b, 'parrot-40')
    put(b, 200, 200)
    const events = run(b, 30)
    expect(casts(events, 'dog-40')).toBeGreaterThan(0)
    expect(casts(events, 'parrot-10') + casts(events, 'parrot-40')).toBe(0)
  })

  test('자는 동료의 스킬은 따라 하지 않는다', () => {
    const b = withSkill('cat-1', ['parrot', 'cat'])
    put(b, 200, 200)
    run(b, TICK)
    b.units.find((u) => u.id === 'cat')!.nap = { from: 0, until: 100, by: -1 }
    gainSkill(b, 'parrot-10')
    expect(casts(run(b, 3), 'parrot-10')).toBe(0)
  })

  test('볼륨 올리기: 잠시 팀의 치명타 확률이 오른다', () => {
    const crits = (loud: boolean) => {
      const b = emptyField({ units: [makeUnit('parrot', { attacksPerSec: 0, level: 40 }), makeUnit('dog', { attacksPerSec: 20 })], wallHp: 1000 })
      if (loud) gainSkill(b, 'parrot-25')
      put(b, 200, 200)
      const hit = run(b, SKILL.parrot25.seconds).filter((e) => e.type === 'hit')
      return hit.filter((e) => e.type === 'hit' && e.crit).length / hit.length
    }
    expect(crits(false)).toBe(0)
    expect(Math.abs(crits(true) - SKILL.parrot25.value)).toBeLessThan(0.12)
  })

  test('앙코르: 서로 다른 동료 스킬을 이어서 쓴다', () => {
    const b = withSkill('parrot-40', ['parrot', 'cat', 'owl', 'mole'])
    put(b, 200, 200)
    for (const id of ['cat-1', 'cat-10', 'owl-1', 'mole-10']) gainSkill(b, id)
    for (const s of b.skills) s.cooldown = s.id === 'parrot-40' ? 0 : 99
    const events = run(b, 3)
    const copied = events.flatMap((e) => (e.type === 'skill' && e.skill !== 'parrot-40' ? [e.skill] : []))
    expect(copied).toHaveLength(SKILL.parrot40.count)
    expect(new Set(copied).size).toBe(copied.length)
  })

  test('3성 신청곡: 카드 스킬이 가끔 한 번 더 나가고, 5성은 더 자주다', () => {
    const rate = (star: number) => {
      const b = withSkill('cat-1', ['parrot', 'cat'], { star })
      put(b, 200, 200)
      const n = casts(run(b, 2000), 'cat-1')
      return n / (2000 / SKILL.cat1.cooldown) - 1
    }
    expect(rate(1)).toBeCloseTo(0, 1)
    expect(Math.abs(rate(3) - SPECIAL.parrot.again[0])).toBeLessThan(0.05)
    expect(Math.abs(rate(5) - SPECIAL.parrot.again[1])).toBeLessThan(0.05)
  })
})

describe('새 링크', () => {
  const link = (id: string, units: CompanionId[]) => withSkill(id, units)

  test('군고구마: 맞은 자리마다 불씨를 남긴다', () => {
    const b = link('link-potato', ['fox', 'mole'])
    const all = Array.from({ length: 6 }, (_, i) => put(b, 60 + i * 60, 200))
    run(b, TICK)
    const hot = all.filter((e) => e.statuses.some((s) => s.kind === 'ember'))
    expect(hot).toHaveLength(LINK.potato.count)
    for (const e of hot) expect(lost(e)).toBeGreaterThan(0)
  })

  test('새벽 합창: 팀이 가진 카드 스킬을 한 번씩 쓰고, 따라 하는 스킬은 부르지 않는다', () => {
    const b = link('link-chorus', ['parrot', 'sparrow', 'cat'])
    put(b, 200, 200)
    for (const id of ['parrot-1', 'parrot-10', 'parrot-40', 'sparrow-1', 'sparrow-25', 'cat-1', 'cat-10']) gainSkill(b, id)
    for (const s of b.skills) s.cooldown = s.id === 'link-chorus' ? 0 : 99
    const events = run(b, 4)
    const copied = events.flatMap((e) => (e.type === 'skill' && e.skill !== 'link-chorus' ? [e.skill] : []))
    expect(new Set(copied)).toEqual(new Set(['parrot-1', 'sparrow-1', 'cat-1', 'cat-10']))
    expect(casts(events, 'cat-1')).toBe(1)
  })

  test('건드리지 마: 방어선 앞의 적만 기절시킨다', () => {
    const b = link('link-prickle', ['hedgehog', 'cat'])
    const [near, far] = [put(b, 200, FIELD.wallY - 30), put(b, 200, 100)]
    run(b, TICK)
    expect(isDisabled(near)).toBe(true)
    expect(lost(far)).toBe(0)
  })

  test('도토리 저금통: 피해를 주고 보호막을 치고 도토리를 모은다', () => {
    const b = link('link-bank', ['squirrel', 'turtle'])
    const e = put(b, 200, 200)
    run(b, TICK)
    expect(lost(e)).toBeGreaterThan(0)
    expect(b.shield).toBeCloseTo(1000 * LINK.bank.shield)
    expect(b.acorns).toBe(LINK.bank.stash)
  })

  test('물걸레 대청소: 모두 밀어내고 방어선을 채운다', () => {
    const b = link('link-mop', ['duck', 'vacuum'])
    b.wallHp = 500
    const [e, boss] = [put(b, 100, 300), put(b, 300, 300, { role: 'midBoss' })]
    run(b, TICK)
    expect(e.y).toBeCloseTo(300 - LINK.mop.push)
    expect(boss.y).toBeCloseTo(300 - LINK.mop.push * BOSS_CONTROL)
    expect(b.wallHp).toBeCloseTo(500 + 1000 * LINK.mop.heal)
  })
})

test('무엇을 섞어도 한 칸에 나가는 스킬이 몰리지 않는다', () => {
  const b = field(['parrot', 'sparrow', 'fox', 'mole'], { star: 5 })
  for (const u of b.units) for (const id of unlockedSkills(u.id, 40)) gainSkill(b, id)
  for (const id of ['link-chorus', 'link-potato', 'link-vine']) gainSkill(b, id)
  for (let i = 0; i < 40; i++) put(b, 50 + (i * 37) % 320, 60 + (i * 53) % 280)
  let most = 0
  for (let i = 0; i < 60 * 30; i++) most = Math.max(most, run(b, 1 / 30).filter((e) => e.type === 'skill').length)
  // 처음에는 가진 스킬이 모두 한꺼번에 나간다
  expect(most).toBeLessThanOrEqual(b.skills.length + 2)
  expect(b.echoes.length).toBeLessThanOrEqual(b.skills.length * 2)
})

test('새 동료의 공격력은 균형표에 있다', () => {
  for (const id of ['fox', 'parrot', 'hedgehog', 'squirrel', 'duck'] as const) expect(UNIT[id].attack).toBeGreaterThan(0)
})
