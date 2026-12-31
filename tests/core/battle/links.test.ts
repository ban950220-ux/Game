import { describe, expect, test } from 'vitest'
import { offerCards } from '../../../src/core/battle/cards'
import { activeLinks } from '../../../src/core/battle/links'
import { gainSkill } from '../../../src/core/battle/skills'
import type { Battle } from '../../../src/core/battle/types'
import { spawnEnemy } from '../../../src/core/battle/waves'
import { COMPANION_IDS, type UnitId } from '../../../src/core/types'
import { emptyField, HUGE, makeUnit, run, teamAt } from '../../helpers'

const links = (levels: Partial<Record<UnitId, number>>) => activeLinks(teamAt(levels)).map((l) => l.id).sort()
const put = (b: Battle, x: number, y: number, kind: 'dust' | 'bug' = 'dust') => {
  const e = spawnEnemy(b, { kind, element: 'earth', x, y })
  e.hp = e.maxHp = e.baseHp = HUGE
  return e
}
const withLink = (id: string, units: UnitId[], attack = 0) => {
  const b = emptyField({ units: units.map((u) => makeUnit(u, { attack: 10, attacksPerSec: attack, level: 15 })) })
  gainSkill(b, id)
  return b
}
const lost = (e: { hp: number }) => HUGE - e.hp

describe('링크 조건', () => {
  test('둘 다 15레벨이어야 한다', () => {
    expect(links({ dog: 1, chick: 15, sparrow: 14 })).toEqual([])
    expect(links({ dog: 1, chick: 15, sparrow: 15 })).toEqual(['link-firebird'])
  })

  test('함께 출전하지 않으면 없다', () => {
    expect(links({ dog: 99, chick: 40 })).toEqual([])
    expect(links({ chick: 40, cat: 40, worm: 40 })).toEqual([])
  })

  test('다섯 링크가 저마다의 짝에서만 나온다', () => {
    expect(links({ sparrow: 15, cat: 15 })).toEqual(['link-thunder'])
    expect(links({ cat: 15, owl: 15 })).toEqual(['link-icy-claw'])
    expect(links({ owl: 15, worm: 15 })).toEqual(['link-midnight'])
    expect(links({ worm: 15, mole: 15 })).toEqual(['link-vine'])
  })

  test('새 동료의 다섯 링크도 저마다의 짝에서만 나온다', () => {
    expect(links({ mole: 15, raccoon: 15 })).toEqual(['link-mud'])
    expect(links({ raccoon: 15, gorilla: 15 })).toEqual(['link-steam'])
    expect(links({ gorilla: 15, turtle: 15 })).toEqual(['link-lava'])
    expect(links({ turtle: 15, vacuum: 15 })).toEqual(['link-magnet'])
    expect(links({ vacuum: 15, chick: 15 })).toEqual(['link-overheat'])
    expect(links({ vacuum: 14, chick: 40 })).toEqual([])
  })

  test('여우, 앵무새, 고슴도치, 다람쥐, 오리는 저마다 옛 동료 하나와 이어진다', () => {
    for (const [pair, id] of [
      [{ fox: 15, mole: 15 }, 'link-potato'], [{ parrot: 15, sparrow: 15 }, 'link-chorus'], [{ hedgehog: 15, cat: 15 }, 'link-prickle'],
      [{ squirrel: 15, turtle: 15 }, 'link-bank'], [{ duck: 15, vacuum: 15 }, 'link-mop'],
    ] as const) expect(links(pair)).toEqual([id])
    expect(links({ fox: 14, mole: 40 })).toEqual([])
    expect(links({ fox: 40, parrot: 40, hedgehog: 40, squirrel: 40, duck: 40 })).toEqual([])
  })

  test('어떤 4명을 골라도 링크는 3개까지다', () => {
    const counts = COMPANION_IDS.flatMap((a, i) => COMPANION_IDS.slice(i + 1).flatMap((c, j) =>
      COMPANION_IDS.slice(i + j + 2).flatMap((d, k) => COMPANION_IDS.slice(i + j + k + 3).map((f) =>
        activeLinks([a, c, d, f].map((id) => ({ id, level: 15 }))).length))))
    expect(counts).toHaveLength(1365)
    expect(Math.max(...counts)).toBe(3)
  })
})

describe('링크 카드', () => {
  const offers = (b: Battle) => Array.from({ length: 300 }, () => offerCards(b)).flat().filter((o) => o.kind === 'link')

  test('조건이 맞을 때만 나오고, 얻은 뒤에는 다시 나오지 않는다', () => {
    const b = emptyField({ units: teamAt({ dog: 1, cat: 15, owl: 15 }) })
    expect(new Set(offers(b).map((o) => o.id))).toEqual(new Set(['link-icy-claw']))
    gainSkill(b, 'link-icy-claw')
    expect(offers(b)).toEqual([])
    expect(offers(emptyField({ units: teamAt({ dog: 1, cat: 14, owl: 15 }) }))).toEqual([])
  })

  test('두 동료를 모두 알려준다', () => {
    const b = emptyField({ units: teamAt({ dog: 1, cat: 15, owl: 15 }) })
    expect(offers(b)[0]!.pair).toEqual(['cat', 'owl'])
  })
})

describe('링크 효과', () => {
  test('불새 떼: 여러 적을 맞히고 태운다', () => {
    const b = withLink('link-firebird', ['chick', 'sparrow'])
    const all = [60, 160, 260, 360].map((x) => put(b, x, 200))
    run(b, 0.1)
    const first = all.map(lost)
    expect(first.every((d) => d > 0)).toBe(true)
    run(b, 1.5)
    all.forEach((e, i) => expect(lost(e)).toBeGreaterThan(first[i]!))
  })

  test('천둥 깃털: 번개가 여러 적에게 번진다', () => {
    const b = withLink('link-thunder', ['sparrow', 'cat'])
    const all = Array.from({ length: 8 }, (_, i) => put(b, 40 + i * 45, 200))
    run(b, 0.1)
    expect(all.filter((e) => lost(e) > 0)).toHaveLength(6)
  })

  test('얼음 발톱: 언 적은 누구에게 맞아도 2배 피해를 받고, 길고양이의 총알이 적을 얼린다', () => {
    const hitOnce = (frozen: boolean) => {
      const b = withLink('link-icy-claw', ['dog', 'cat', 'owl'])
      b.units.find((u) => u.id === 'dog')!.attacksPerSec = 1
      const e = put(b, 210, 300)
      if (frozen) e.statuses.push({ kind: 'freeze', until: 9, value: 0, unit: 'owl', element: 'water', nextTick: 9 })
      run(b, 0.5)
      return lost(e)
    }
    expect(hitOnce(true)).toBeCloseTo(hitOnce(false) * 2)

    const b = withLink('link-icy-claw', ['cat', 'owl'], 1)
    const e = put(b, 210, 300)
    run(b, 0.6)
    expect(e.statuses.some((s) => s.kind === 'freeze')).toBe(true)
  })

  test('한밤의 독서: 잠든 적은 움직이지도 때리지도 못한다', () => {
    const b = withLink('link-midnight', ['owl', 'worm'])
    const e = put(b, 210, 200)
    run(b, 0.1)
    const y = e.y
    expect(e.statuses.map((s) => s.kind)).toContain('sleep')
    run(b, 1)
    expect(e.y).toBe(y)
  })

  test('덩굴 화분: 묶인 적은 움직이지 못하지만, 이미 닿은 적은 때릴 수 있다', () => {
    const b = withLink('link-vine', ['worm', 'mole'])
    const walker = put(b, 210, 150)
    const bug = put(b, 210, 160, 'bug')
    run(b, 0.1)
    const y = walker.y
    expect(walker.statuses.map((s) => s.kind)).toContain('root')
    const events = run(b, 1.5)
    expect(walker.y).toBe(y)
    expect(events.some((ev) => ev.type === 'wall-hit' && ev.enemyId === bug.id)).toBe(true)
  })
})
