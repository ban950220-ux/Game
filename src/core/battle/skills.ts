import { CARD, SKILL_TIMING } from '../../data/balance'
import { SKILLS, type Effect } from '../../data/companions'
import { applyStatus, damageEnemy, distance, onScreen, targetsByWall } from './combat'
import type { Battle, BattleEvent, Enemy, SkillState, UnitState } from './types'

type Damage = Extract<Effect, { type: 'damage' }>

/** 스킬을 새로 얻거나, 이미 있으면 한 단계 올린다. */
export function gainSkill(b: Battle, id: string): void {
  const owned = b.skills.find((s) => s.id === id)
  if (owned) owned.rank = Math.min(CARD.maxRank, owned.rank + 1)
  else b.skills.push({ id, owner: SKILLS[id]!.owner, rank: 1, cooldown: 0 })
}

export const rankPower = (rank: number) => 1 + CARD.powerPerRank * (rank - 1)

export function updateSkills(b: Battle, dt: number, events: BattleEvent[]): void {
  const due = b.strikes.filter((s) => s.at <= b.time)
  if (due.length > 0) {
    b.strikes = b.strikes.filter((s) => s.at > b.time)
    for (const s of due) {
      const skill = b.skills.find((k) => k.id === s.skill)
      if (skill) strike(b, skill, s.left, events)
    }
  }
  for (const skill of b.skills) {
    const { cooldown, effect } = SKILLS[skill.id]!
    if (effect.type === 'passive' || effect.type === 'bulletElement') continue
    skill.cooldown = Math.max(0, skill.cooldown - dt)
    if (skill.cooldown > 0 || !b.enemies.some(onScreen)) continue
    skill.cooldown = cooldown
    if (effect.type === 'damage') strike(b, skill, effect.hits ?? 1, events)
    else if (effect.type === 'shield') castShield(b, skill, effect.ratio, events)
    else castZone(b, skill, effect, events)
  }
}

export function updateZones(b: Battle, events: BattleEvent[]): void {
  if (b.zones.length === 0) return
  b.zones = b.zones.filter((z) => z.until > b.time)
  for (const z of b.zones) {
    if (b.time < z.nextTick) continue
    z.nextTick += SKILL_TIMING.tickEvery
    const by = { unit: z.unit, element: ownerOf(b, z.unit).element, crit: false }
    for (const e of b.enemies) {
      if (onScreen(e) && distance(e, z) <= z.radius + e.radius) damageEnemy(b, e, z.dps * SKILL_TIMING.tickEvery, by, events)
    }
  }
}

function ownerOf(b: Battle, id: UnitState['id']): UnitState {
  const unit = b.units.find((u) => u.id === id)
  if (!unit) throw new Error(`출전하지 않은 동료의 스킬: ${id}`)
  return unit
}

/** 한 번 때리고, 연타가 남았으면 잠시 뒤에 이어서 때린다. */
function strike(b: Battle, skill: SkillState, left: number, events: BattleEvent[]): void {
  const effect = SKILLS[skill.id]!.effect as Damage
  const unit = ownerOf(b, skill.owner)
  const targets = pickTargets(b, unit, effect)
  if (targets.length === 0) return
  const scale = rankPower(skill.rank)
  const amount = unit.attack * b.buffs.attack * effect.power * scale
  events.push({
    type: 'skill', skill: skill.id, unit: unit.id, x: unit.x, y: unit.y, radius: effect.radius ?? 0,
    targets: targets.map(({ x, y }) => ({ x, y })),
  })
  for (const e of targets) {
    damageEnemy(b, e, amount, { unit: unit.id, element: unit.element, crit: b.rng.next() < unit.critChance }, events)
    if (effect.status) applyStatus(b, e, effect.status, unit, scale)
  }
  if (left > 1) b.strikes.push({ at: b.time + SKILL_TIMING.hitEvery, skill: skill.id, left: left - 1 })
}

function castShield(b: Battle, skill: SkillState, ratio: number, events: BattleEvent[]): void {
  b.shield = Math.max(b.shield, b.wallMaxHp * ratio * rankPower(skill.rank))
  const { id, x, y } = ownerOf(b, skill.owner)
  events.push({ type: 'skill', skill: skill.id, unit: id, x, y, radius: 0, targets: [] })
}

function castZone(b: Battle, skill: SkillState, effect: Extract<Effect, { type: 'zone' }>, events: BattleEvent[]): void {
  const unit = ownerOf(b, skill.owner)
  const { x, y } = densest(targetsByWall(b), effect.radius)[0]!
  b.zones.push({
    id: b.nextId++, skill: skill.id, unit: unit.id, x, y, radius: effect.radius,
    dps: unit.attack * b.buffs.attack * effect.power * rankPower(skill.rank),
    until: b.time + effect.duration, nextTick: b.time,
  })
  events.push({ type: 'skill', skill: skill.id, unit: unit.id, x: unit.x, y: unit.y, radius: effect.radius, targets: [{ x, y }] })
}

function pickTargets(b: Battle, unit: UnitState, effect: Damage): Enemy[] {
  const all = targetsByWall(b)
  const first = all[0]
  if (!first) return []
  switch (effect.shape) {
    case 'single':
      return [first]
    case 'all':
      return all
    case 'strongest':
      return [all.reduce((best, e) => (e.hp > best.hp ? e : best))]
    case 'multi':
      return [...all].sort((p, q) => distance(p, first) - distance(q, first)).slice(0, effect.count)
    case 'area':
      return densest(all, effect.radius!)
    case 'line':
      return onLine(all, unit, first, effect.radius!)
  }
}

/** 반경 안에 적이 가장 많이 모인 무리. 맨 앞이 무리의 중심이다. */
function densest(all: Enemy[], radius: number): Enemy[] {
  let best: Enemy[] = []
  for (const center of all) {
    const group = all.filter((e) => distance(e, center) <= radius)
    if (group.length > best.length) best = [center, ...group.filter((e) => e !== center)]
  }
  return best
}

/** from에서 to 방향으로 끝까지 뻗은 줄에 걸친 적. */
function onLine(all: Enemy[], from: { x: number; y: number }, to: Enemy, halfWidth: number): Enemy[] {
  const length = distance(from, to) || 1
  const ux = (to.x - from.x) / length
  const uy = (to.y - from.y) / length
  return all.filter((e) => {
    const dx = e.x - from.x
    const dy = e.y - from.y
    return dx * ux + dy * uy >= 0 && Math.abs(dx * uy - dy * ux) <= halfWidth + e.radius
  })
}
