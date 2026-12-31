import { ACORNS, ECHO, EMBER, FIELD, TRAP_STEP } from '../../data/balance'
import { SKILLS, type Effect } from '../../data/companions'
import { attackOf, critOf, damageEnemy, distance, onScreen, targetsByWall } from './combat'
import { isAsleep } from './foes'
import { againChance, emberSpread, healFactor, prickly } from './specials'
import type { ActiveStatus, Battle, BattleEvent, Boost, Enemy, SkillState, UnitState } from './types'

type Of<T extends Effect['type']> = Extract<Effect, { type: T }>

/** 방어선을 채우는 유일한 길. 오리의 '뽀송뽀송'이 모두에 듣는다. */
export function mend(b: Battle, amount: number): number {
  const filled = b.wallHp + amount * healFactor(b)
  b.wallHp = Math.min(b.wallMaxHp, filled)
  return filled - b.wallHp
}

/** 몇 초에 걸쳐 채우는 것들을 이번 칸만큼 채운다. */
export function updateBaths(b: Battle, dt: number): void {
  if (b.baths.length === 0) return
  for (const bath of b.baths) {
    const now = Math.min(bath.left, bath.perSec * dt)
    bath.left -= now
    mend(b, now)
  }
  b.baths = b.baths.filter((bath) => bath.left > 0)
}

export function castMend(b: Battle, effect: Of<'mend'>, scale: number): void {
  const amount = b.wallMaxHp * effect.ratio * scale
  if (effect.seconds) b.baths.push({ left: amount, perSec: amount / effect.seconds })
  else mend(b, amount)
  if (effect.boost) boost(b, 'speed', effect.boost.value * scale, effect.boost.seconds)
}

export function boost(b: Battle, stat: Boost['stat'], value: number, seconds: number): void {
  b.boosts = b.boosts.filter((x) => x.until > b.time)
  b.boosts.push({ stat, value, until: b.time + seconds })
}

/** 불씨가 붙은 자리에서 터진다. 둘레의 적이 함께 다치고, 3성이면 옆으로 옮겨붙는다. */
export function popEmber(b: Battle, at: Enemy, ember: ActiveStatus, power: number, events: BattleEvent[]): void {
  events.push({ type: 'pop', what: 'ember', x: at.x, y: at.y, radius: EMBER.radius })
  const near = b.enemies.filter((e) => onScreen(e) && distance(e, at) <= EMBER.radius + e.radius)
  for (const e of near) damageEnemy(b, e, ember.value * power, { ...ember, crit: false }, events)
  const { count, share, reach } = emberSpread(b)
  // 옮겨붙은 불씨는 다시 옮겨붙지 않는다
  if (count === 0 || ember.spread) return
  const next = b.enemies.filter((e) => e !== at && onScreen(e) && distance(e, at) <= reach)
  for (const e of next.sort((p, q) => distance(p, at) - distance(q, at) || p.id - q.id).slice(0, count)) {
    kindle(b, e, { ...ember, until: b.time + EMBER.delay, value: ember.value * share, spread: true })
  }
}

/** 불씨를 붙인다. 이미 있으면 피해를 더하고, 터지는 때는 늦추지 않는다. 옮겨붙은 것은 따로 쌓아야 다시 옮겨붙지 않는다. */
export function kindle(b: Battle, e: Enemy, ember: ActiveStatus): void {
  const old = e.statuses.find((s) => s.kind === 'ember' && !!s.spread === !!ember.spread)
  if (old) old.value += ember.value
  else e.statuses.push(ember)
}

export const hasEmber = (e: Enemy) => e.statuses.some((s) => s.kind === 'ember')

/** 걸린 불씨를 떼어 내며 터뜨린다. */
export function popAll(b: Battle, e: Enemy, power: number, events: BattleEvent[]): void {
  const embers = e.statuses.filter((s) => s.kind === 'ember')
  if (embers.length === 0) return
  e.statuses = e.statuses.filter((s) => s.kind !== 'ember')
  for (const s of embers) popEmber(b, e, s, power, events)
}

/** 부채질. 지금 붙어 있는 것만 터뜨린다(터지며 옮겨붙은 것은 남는다). */
export function castFan(b: Battle, power: number, events: BattleEvent[]): void {
  for (const e of b.enemies.filter((e) => onScreen(e) && hasEmber(e))) popAll(b, e, power, events)
}

/** 웅크린다. 이미 웅크리고 있으면 센 쪽을 남겨서, 약하게 따라 해도 약해지지 않는다. */
export function raiseThorns(b: Battle, power: number, seconds: number): void {
  const now = b.time < b.thorns.until ? b.thorns.power : 0
  b.thorns = { until: Math.max(b.thorns.until, b.time + seconds), power: Math.max(now, power) }
}

/** 방어선을 때린 적이 되맞는다. */
export function prick(b: Battle, e: Enemy, events: BattleEvent[]): void {
  const unit = b.units.find((u) => u.id === 'hedgehog')
  if (!unit) return
  const power = prickly(b) + (b.time < b.thorns.until ? b.thorns.power : 0)
  if (power > 0) damageEnemy(b, e, attackOf(b, unit) * power, { unit: unit.id, element: unit.element, crit: false }, events)
}

export function stash(b: Battle, count: number): void {
  b.acorns = Math.min(ACORNS.max, b.acorns + count)
}

/** 도토리 count개를 방어선에 가까운 적부터 돌아가며 맞힌다. */
export function pourAcorns(b: Battle, unit: UnitState, count: number, power: number, events: BattleEvent[]): Enemy[] {
  const all = targetsByWall(b)
  const hit: Enemy[] = []
  for (let i = 0; i < count && all.length > 0; i++) {
    const e = all[i % all.length]!
    hit.push(e)
    damageEnemy(b, e, attackOf(b, unit) * power, { unit: unit.id, element: unit.element, crit: b.rng.next() < critOf(b, unit) }, events)
  }
  return hit
}

/** 다가오는 적의 앞에 덫을 숨긴다. 너무 많으면 오래된 것부터 없앤다. */
export function hideTraps(b: Battle, unit: UnitState, effect: Of<'traps'>, scale: number): { x: number; y: number }[] {
  const all = targetsByWall(b)
  const placed = Array.from({ length: effect.count }, (_, i) => {
    const e = all[i % all.length]!
    const lane = Math.floor(i / all.length)
    const x = e.x + Math.ceil(lane / 2) * (lane % 2 ? 1 : -1) * effect.radius * 1.2
    return {
      id: b.nextId++, unit: unit.id, radius: effect.radius, damage: attackOf(b, unit) * effect.power * scale,
      x: Math.min(FIELD.spawnRight, Math.max(FIELD.spawnLeft, x)),
      y: Math.min(FIELD.wallY - 10, e.y + 40 + b.rng.next() * 60),
    }
  })
  b.traps = [...b.traps, ...placed].slice(-effect.max)
  return placed
}

export function updateTraps(b: Battle, events: BattleEvent[]): void {
  if (b.traps.length === 0) return
  const stepped = b.traps.filter((t) => b.enemies.some((e) => onScreen(e) && distance(e, t) <= TRAP_STEP + e.radius))
  if (stepped.length === 0) return
  b.traps = b.traps.filter((t) => !stepped.includes(t))
  for (const t of stepped) {
    events.push({ type: 'pop', what: 'trap', x: t.x, y: t.y, radius: t.radius })
    const element = b.units.find((u) => u.id === t.unit)!.element
    for (const e of b.enemies) {
      if (onScreen(e) && distance(e, t) <= t.radius + e.radius) damageEnemy(b, e, t.damage, { unit: t.unit, element, crit: false }, events)
    }
  }
}

/** 따라 하는 스킬끼리는 서로 부르지 않는다. 끝없이 이어지지 않게 */
const isCastable = (s: SkillState) => !['passive', 'bulletElement', 'echo'].includes(SKILLS[s.id]!.effect.type)

/** 지금 따라 할 수 있는 스킬 */
export function echoable(b: Battle, pick: Of<'echo'>['pick']): SkillState[] {
  const awake = (s: SkillState) => b.units.some((u) => u.id === s.owner && !isAsleep(b, u))
  const all = b.skills.filter((s) => isCastable(s) && awake(s))
  if (pick === 'all') return all
  const friends = all.filter((s) => s.owner !== 'dog')
  return pick === 'last' ? friends.filter((s) => s.id === b.lastCast) : friends
}

/** 따라 할 스킬들을 조금씩 늦춰 줄 세운다. */
export function castEcho(b: Battle, effect: Of<'echo'>, scale: number): void {
  let left = echoable(b, effect.pick)
  for (let i = 1; i <= effect.count && left.length > 0; i++) {
    const next = effect.pick === 'random' ? b.rng.pick(left) : left[0]!
    left = left.filter((s) => s !== next)
    b.echoes.push({ at: b.time + ECHO.gap * i, skill: next.id, power: effect.power * scale })
  }
}

/** 카드 스킬이 제때 나갔을 때. 앵무새가 기억하고, 신청곡이면 한 번 더 부른다. */
export function heard(b: Battle, skill: SkillState): void {
  if (!isCastable(skill)) return
  if (skill.owner !== 'dog') b.lastCast = skill.id
  const chance = againChance(b)
  if (chance > 0 && b.rng.next() < chance) b.echoes.push({ at: b.time + ECHO.again, skill: skill.id, power: 1 })
}
