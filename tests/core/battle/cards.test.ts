import { describe, expect, test } from 'vitest'
import { createBattle, step } from '../../../src/core/battle/battle'
import { autoPick, offerCards, pickCard, rerollCards } from '../../../src/core/battle/cards'
import { gainSkill } from '../../../src/core/battle/skills'
import type { Battle, CardOffer, CardStyle } from '../../../src/core/battle/types'
import { SKILLS, unlockedSkills } from '../../../src/data/companions'
import { practiceBattle } from '../../practice'
import { choosing, emptyField, makeInput, makePlan, playToEnd, run, teamAt } from '../../helpers'

const field = (levels: Parameters<typeof teamAt>[0]) => emptyField({ units: teamAt(levels) })
const manyOffers = (b: Battle, times = 300) => Array.from({ length: times }, () => offerCards(b)).flat()
const ids = (offers: CardOffer[]) => new Set(offers.map((o) => o.id))
const master = (b: Battle, id: string) => { for (let i = 0; i < 3; i++) gainSkill(b, id) }

describe('나오는 카드', () => {
  test('해금 레벨이 안 된 카드는 나오지 않고, 되면 나온다', () => {
    expect(ids(manyOffers(field({ dog: 1, owl: 9 })))).not.toContain('owl-10')
    expect(ids(manyOffers(field({ dog: 1, owl: 10 })))).toContain('owl-10')
  })

  test('데려가지 않은 동료의 카드는 나오지 않는다', () => {
    const owners = new Set(manyOffers(field({ dog: 40, owl: 40 })).map((o) => o.owner))
    expect(owners).toEqual(new Set(['dog', 'owl']))
  })

  test('한 번에 나오는 3장은 서로 다르다', () => {
    const b = field({ dog: 1, cat: 1, owl: 1 })
    for (let i = 0; i < 200; i++) expect(ids(offerCards(b)).size).toBe(3)
  })

  test('더 배울 것이 없어도 서로 다른 3장이 나온다', () => {
    const b = field({ dog: 40, owl: 40 })
    for (const u of b.units) for (const id of u.skills) if (id !== 'dog-bullet') master(b, id)
    const offers = offerCards(b)
    expect(ids(offers).size).toBe(3)
    expect(offers.filter((o) => o.kind === 'filler').length).toBeGreaterThanOrEqual(2)
  })

  test('강아지 혼자 막 시작해도 3장이 나온다', () => {
    expect(offerCards(field({ dog: 1 }))).toHaveLength(3)
  })

  test('얻은 스킬은 강화로 나오고, 3단계가 되면 나오지 않는다', () => {
    const b = field({ dog: 1, owl: 1 })
    gainSkill(b, 'owl-1')
    expect(manyOffers(b).find((o) => o.id === 'owl-1')).toMatchObject({ kind: 'upgrade', rank: 2 })
    gainSkill(b, 'owl-1')
    gainSkill(b, 'owl-1')
    expect(ids(manyOffers(b))).not.toContain('owl-1')
  })

  test('강화 카드는 얼마나 세지는지 알려주고, 지속 능력은 원래 설명을 보여준다', () => {
    const b = field({ dog: 1, owl: 1 })
    gainSkill(b, 'owl-1')
    gainSkill(b, 'dog-1')
    const seen = manyOffers(b)
    expect(seen.find((o) => o.id === 'owl-1')!.desc).toContain('40%')
    expect(seen.find((o) => o.id === 'dog-1')!.desc).toBe('총알을 한 발 더 쏴요')
  })

  test('높은 레벨에서 해금한 카드가 더 자주 나온다', () => {
    const n = (id: string) => all.filter((o) => o.id === id).length
    const all = manyOffers(field({ dog: 40, owl: 40, cat: 40 }), 3000)
    expect(n('owl-40')).toBeGreaterThan(n('owl-1') * 1.5)
  })

  test('지금과 같은 속성 탄환은 나오지 않는다', () => {
    const b = field({ dog: 1 })
    b.units[0]!.element = 'fire'
    const seen = ids(manyOffers(b))
    expect(seen).not.toContain('fire-bullet')
    expect(seen).toContain('water-bullet')
  })
})

describe('고르기', () => {
  test('경험치가 차면 레벨이 오르고, 고르는 동안 전투가 멈춘다', () => {
    const b = choosing()
    expect(b.status).toBe('choosing')
    expect(b.level).toBe(2)
    expect(b.offers).toHaveLength(3)
    const time = b.time
    expect(step(b)).toEqual([])
    expect(b.time).toBe(time)
  })

  test('고르면 스킬을 얻고 전투가 이어진다', () => {
    const b = choosing()
    b.xp = 0
    b.offers = [offer({ id: 'owl-1' }), offer({ id: 'cat-1' }), offer({ id: 'cat-10' })]
    pickCard(b, 1)
    expect(b.status).toBe('running')
    expect(b.offers).toEqual([])
    expect(b.skills).toMatchObject([{ id: 'cat-1', rank: 1 }])
    const time = b.time
    step(b)
    expect(b.time).toBeGreaterThan(time)
  })

  test('한꺼번에 두 번 오를 경험치면 두 번 고른다', () => {
    const b = emptyField({ units: teamAt({ dog: 1 }) })
    b.xp = 6 + 7.68
    run(b, 0.1)
    pickCard(b, 0)
    run(b, 0.1)
    expect(b.status).toBe('choosing')
    pickCard(b, 0)
    run(b, 0.1)
    expect(b.status).toBe('running')
    expect(b.level).toBe(3)
  })

  test('다시 뽑기는 받은 횟수만큼만 되고, 방금 본 카드를 피한다', () => {
    const b = choosing({ rerolls: 2 })
    const before = ids(b.offers)
    expect(rerollCards(b)).toBe(true)
    for (const o of b.offers) expect(before).not.toContain(o.id)
    expect(rerollCards(b)).toBe(true)
    const last = b.offers
    expect(rerollCards(b)).toBe(false)
    expect(b.offers).toBe(last)
  })

  test('속성 탄환은 강아지 공격 속성을 바꾼다', () => {
    const b = choosing()
    b.offers = [offer({ id: 'fire-bullet', element: 'fire' }), offer({ id: 'owl-1' }), offer({ id: 'cat-1' })]
    pickCard(b, 0)
    expect(b.units.find((u) => u.id === 'dog')!.element).toBe('fire')
  })

  test('채움 카드: 방어선 수리는 15%를 채우되 최대치를 넘지 않는다', () => {
    const repair = (wallHp: number) => {
      const b = choosing({ wallHp: 1000 })
      b.wallHp = wallHp
      b.offers = [offer({ id: 'repair', kind: 'filler' }), offer({ id: 'owl-1' }), offer({ id: 'cat-1' })]
      pickCard(b, 0)
      return b.wallHp
    }
    expect(repair(500)).toBe(650)
    expect(repair(990)).toBe(1000)
  })

  test('한 판에 10번 안팎으로 고른다', () => {
    const picks = [1, 2, 3, 4, 5, 6].map((seed) => {
      const { events } = playToEnd(makeInput({ seed, attack: 1e6 }))
      return events.filter((e) => e.type === 'level-up').length
    })
    for (const n of picks) {
      expect(n).toBeGreaterThanOrEqual(8)
      expect(n).toBeLessThanOrEqual(12)
    }
  })
})

describe('자동 선택', () => {
  const atk = offer({ id: 'cat-1', tag: 'attack' })
  const def = offer({ id: 'mole-25', tag: 'defense' })
  const up = offer({ id: 'owl-1', kind: 'upgrade', tag: 'attack' })

  test('성향에 맞는 카드를 먼저 고른다', () => {
    expect(autoPick([atk, def, up], 'defense')).toBe(1)
    expect(autoPick([def, up, atk], 'attack')).toBe(2)
    expect(autoPick([up, def, atk], 'balanced')).toBe(1)
  })

  test('성향에 맞는 강화보다 새 능력을 먼저 배운다', () => {
    const upDef = offer({ id: 'owl-1', kind: 'upgrade', tag: 'defense' })
    expect(autoPick([upDef, atk], 'defense')).toBe(1)
    expect(autoPick([up, upDef], 'defense')).toBe(1)
  })

  test('지금보다 불리해지는 속성 탄환은 고르지 않는다', () => {
    const bad = offer({ id: 'fire-bullet', element: 'fire', matchup: 'bad' })
    expect(autoPick([bad, up, up], 'attack')).toBe(1)
  })

  test('물 적만 나오는 판에서 불 탄환은 불리, 전기 탄환은 유리로 표시된다', () => {
    const b = emptyField({
      units: teamAt({ dog: 1 }),
      plan: makePlan({ elements: ['water'], midBoss: { kind: 'dust', element: 'water' } }),
    })
    const seen = manyOffers(b)
    expect(seen.find((o) => o.id === 'fire-bullet')).toMatchObject({ matchup: 'bad' })
    expect(seen.find((o) => o.id === 'electric-bullet')).toMatchObject({ matchup: 'good' })
    expect(seen.find((o) => o.id === 'wood-bullet')).toMatchObject({ matchup: 'even' })
  })
})

test('적을 늦추거나 멈추거나 밀어내거나 방어선을 채우는 스킬은 방어, 나머지 피해 스킬은 공격으로 나뉜다', () => {
  const defense = Object.values(SKILLS).filter((s) => s.tag === 'defense').map((s) => s.id).sort()
  expect(defense).toEqual([
    'cat-40', 'duck-1', 'duck-10', 'duck-25', 'duck-40', 'gorilla-1', 'gorilla-40', 'hedgehog-10',
    'link-magnet', 'link-midnight', 'link-mop', 'link-mud', 'link-prickle', 'link-vine',
    'mole-1', 'mole-25', 'mole-40', 'owl-1', 'owl-10', 'owl-25', 'owl-40',
    'raccoon-1', 'raccoon-10', 'raccoon-25', 'raccoon-40', 'turtle-10', 'turtle-25', 'turtle-40',
    'vacuum-10', 'vacuum-40',
  ])
})

test('연습 팀으로 한 판을 하면 성향에 따라 배우는 능력이 달라진다', () => {
  const learned = (style: CardStyle) => {
    const b = createBattle(practiceBattle(1))
    while (b.skills.length < 4 && b.status !== 'won' && b.status !== 'lost') {
      if (b.status === 'choosing') pickCard(b, autoPick(b.offers, style))
      step(b)
    }
    return b.skills.map((s) => s.id)
  }
  expect(learned('defense')).not.toEqual(learned('attack'))
})

test('레벨별로 해금되는 스킬', () => {
  expect(unlockedSkills('dog', 1)).toEqual(['dog-1', 'dog-bullet'])
  expect(unlockedSkills('owl', 1)).toEqual(['owl-1'])
  expect(unlockedSkills('owl', 24)).toEqual(['owl-1', 'owl-10'])
  expect(unlockedSkills('owl', 40)).toEqual(['owl-1', 'owl-10', 'owl-25', 'owl-40'])
})

function offer(over: Partial<CardOffer>): CardOffer {
  return { kind: 'new', id: 'x', name: '', desc: '', owner: 'dog', tag: 'attack', rank: 1, ...over }
}
