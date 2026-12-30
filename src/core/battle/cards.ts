import { CARD, LINK } from '../../data/balance'
import { SKILLS } from '../../data/companions'
import { ELEMENT_IDS, ELEMENTS } from '../../data/elements'
import { elementMultiplier } from '../element'
import type { Element } from '../types'
import { activeLinks } from './links'
import { gainSkill } from './skills'
import type { Battle, BattleEvent, CardOffer, CardStyle } from './types'

export const xpNeeded = (level: number) => CARD.xpBase * CARD.xpGrowth ** (level - 1)

const percent = (ratio: number) => `${Math.round(ratio * 100)}%`

const FILLERS: { offer: CardOffer; apply(b: Battle): void }[] = [
  {
    offer: filler('repair', '방어선 수리', `방어선 체력을 ${percent(CARD.repair)} 채워요`, 'defense'),
    apply: (b) => { b.wallHp = Math.min(b.wallMaxHp, b.wallHp + b.wallMaxHp * CARD.repair) },
  },
  {
    offer: filler('snack', '간식 타임', `이번 판 공격력이 ${percent(CARD.snackAttack)} 늘어요`, 'attack'),
    apply: (b) => { b.buffs.attack += CARD.snackAttack },
  },
  {
    offer: filler('wag', '꼬리 흔들기', `이번 판 공격 속도가 ${percent(CARD.wagSpeed)} 늘어요`, 'attack'),
    apply: (b) => { b.buffs.speed += CARD.wagSpeed },
  },
]

function filler(id: string, name: string, desc: string, tag: CardOffer['tag']): CardOffer {
  return { kind: 'filler', id, name, desc, owner: null, tag, rank: 1 }
}

/** 경험치가 찼으면 레벨을 올리고 카드를 고르게 한다. */
export function checkLevelUp(b: Battle, events: BattleEvent[]): void {
  const need = xpNeeded(b.level)
  if (b.xp < need) return
  b.xp -= need
  b.level++
  b.status = 'choosing'
  b.offers = offerCards(b)
  events.push({ type: 'level-up', level: b.level })
}

/** 서로 다른 카드 3장. 배울 것이 모자라면 채움 카드로 채운다. */
export function offerCards(b: Battle, avoid: string[] = []): CardOffer[] {
  const pool = candidates(b)
  const fresh = pool.filter(([o]) => !avoid.includes(o.id))
  let left = fresh.length >= CARD.offers ? fresh : pool
  const picked: CardOffer[] = []
  while (picked.length < CARD.offers && left.length > 0) {
    const next = b.rng.weighted(left)
    picked.push(next)
    left = left.filter(([o]) => o !== next)
  }
  return [...picked, ...FILLERS.map((f) => f.offer)].slice(0, CARD.offers)
}

function candidates(b: Battle): [CardOffer, number][] {
  const links = activeLinks(b.units)
    .filter(({ id }) => !b.skills.some((s) => s.id === id))
    .map(({ id, name, desc, owner, tag, pair }): [CardOffer, number] =>
      [{ kind: 'link', id, name, desc, owner, tag, pair, rank: 1 }, LINK.weight])
  return [...links, ...unlocked(b)]
}

function unlocked(b: Battle): [CardOffer, number][] {
  return b.units.flatMap((unit) =>
    unit.skills.flatMap((id): [CardOffer, number][] => {
      const skill = SKILLS[id]!
      const weight = CARD.weight[skill.unlockLevel ?? 1]
      if (skill.effect.type === 'bulletElement') return [[bulletOffer(b, unit.element), weight]]
      const rank = (b.skills.find((s) => s.id === id)?.rank ?? 0) + 1
      if (rank > CARD.maxRank) return []
      const { name, owner, tag } = skill
      const stronger = rank > 1 && skill.effect.type !== 'passive'
      const desc = stronger ? `위력이 ${percent(CARD.powerPerRank)} 더 세져요` : skill.desc
      return [[{ kind: rank === 1 ? 'new' : 'upgrade', id, name, desc, owner, tag, rank }, weight]]
    }),
  )
}

function bulletOffer(b: Battle, current: Element | null): CardOffer {
  const element = b.rng.pick(ELEMENT_IDS.filter((e) => e !== current))
  const enemies = [...b.plan.elements, b.plan.midBoss.element, ...(b.plan.mainBoss ? [b.plan.mainBoss.element] : [])]
  const value = (attacker: Element | null) => enemies.reduce((sum, e) => sum + elementMultiplier(attacker, e), 0)
  const change = value(element) - value(current)
  const { name } = ELEMENTS[element]
  return {
    kind: 'new', id: `${element}-bullet`, name: `${name} 탄환`, desc: `강아지 총알이 ${name} 속성이 돼요`,
    owner: 'dog', tag: 'attack', rank: 1, element,
    matchup: change > 0 ? 'good' : change < 0 ? 'bad' : 'even',
  }
}

export function pickCard(b: Battle, index: number): void {
  const offer = b.offers[index]
  if (b.status !== 'choosing' || !offer) return
  const fill = FILLERS.find((f) => f.offer.id === offer.id)
  if (fill) fill.apply(b)
  else if (offer.element) b.units.find((u) => u.id === 'dog')!.element = offer.element
  else gainSkill(b, offer.id)
  b.offers = []
  b.status = 'running'
}

export function rerollCards(b: Battle): boolean {
  if (b.status !== 'choosing' || b.rerollsLeft <= 0) return false
  b.rerollsLeft--
  b.offers = offerCards(b, b.offers.map((o) => o.id))
  return true
}

/**
 * 링크 > 새 능력 > 강화 > 채움 순서로 고르고, 같은 종류끼리는 성향에 맞는 것을 고른다.
 * 성향을 앞세우면 같은 스킬만 강화하다가 새 능력을 못 배워 승률이 크게 떨어진다.
 */
export function autoPick(offers: CardOffer[], style: CardStyle): number {
  const kinds = { link: 100, new: 3, upgrade: 2, filler: 1 }
  const score = (o: CardOffer) => kinds[o.kind] + (o.tag === style ? 0.5 : 0) - (o.matchup === 'bad' ? 50 : 0)
  return offers.reduce((best, o, i) => (score(o) > score(offers[best]!) ? i : best), 0)
}
