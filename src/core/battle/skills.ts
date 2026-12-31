import { BOSS_CONTROL, CARD, FIELD, GATHER_RADIUS, SKILL_TIMING, THORNS_WAIT, WORTH_MENDING } from '../../data/balance'
import { SKILLS, type Effect } from '../../data/companions'
import { applyStatus, attackOf, boostOf, critOf, damageEnemy, distance, onScreen, passiveTotal, pushBack, targetsByWall } from './combat'
import { isAfloat, isAsleep, stopLine } from './foes'
import { boost, castEcho, castFan, castMend, echoable, hasEmber, heard, hideTraps, mend, pourAcorns, stash } from './tricks'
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
      if (skill) strike(b, skill, s.left, s.power, false, events)
    }
  }
  const calls = b.echoes.filter((s) => s.at <= b.time)
  if (calls.length > 0) {
    b.echoes = b.echoes.filter((s) => s.at > b.time)
    for (const s of calls) {
      const skill = b.skills.find((k) => k.id === s.skill)
      if (skill && !isAsleep(b, ownerOf(b, skill.owner)) && b.enemies.some(onScreen)) cast(b, skill, s.power, true, events)
    }
  }
  const haste = 1 + passiveTotal(b, 'haste') + boostOf(b, 'speed')
  for (const skill of b.skills) {
    const { cooldown, effect } = SKILLS[skill.id]!
    if (effect.type === 'passive' || effect.type === 'bulletElement') continue
    if (isAsleep(b, ownerOf(b, skill.owner))) continue
    skill.cooldown = Math.max(0, skill.cooldown - dt * haste)
    if (skill.cooldown > 0 || !b.enemies.some(onScreen) || !isWorth(b, skill, effect)) continue
    skill.cooldown = cooldown
    cast(b, skill, 1, false, events)
    heard(b, skill)
  }
}

/** 지금 쓰면 보람이 있는지. 아니면 때가 될 때까지 기다린다. */
function isWorth(b: Battle, skill: SkillState, effect: Effect): boolean {
  switch (effect.type) {
    case 'damage': {
      const { depth, shape, radius } = effect
      if (depth) return b.enemies.some((e) => onScreen(e) && inFront(e, depth))
      return shape !== 'spread' || distance(targetsByWall(b)[0]!, ownerOf(b, skill.owner)) <= radius!
    }
    case 'fan': return b.enemies.some((e) => onScreen(e) && hasEmber(e))
    case 'echo': return echoable(b, effect.pick).length > 0
    case 'thorns': return b.enemies.some((e) => onScreen(e) && e.y >= stopLine(e) - THORNS_WAIT)
    case 'acorns': return b.acorns >= effect.min
    case 'mend': return !!effect.boost || b.wallHp < b.wallMaxHp * WORTH_MENDING
    default: return true
  }
}

/** 스킬을 쓴다. power는 따라 할 때 약해지는 만큼이고, echo면 모은 것을 비우지 않는다. */
function cast(b: Battle, skill: SkillState, power: number, echo: boolean, events: BattleEvent[]): void {
  const { effect } = SKILLS[skill.id]!
  const unit = ownerOf(b, skill.owner)
  const scale = rankPower(skill.rank) * power
  const show = (targets: { x: number; y: number }[] = [], radius = 0) =>
    events.push({
      type: 'skill', skill: skill.id, unit: unit.id, x: unit.x, y: unit.y, radius, targets: targets.map(({ x, y }) => ({ x, y })), echo,
    })
  switch (effect.type) {
    case 'damage':
      return strike(b, skill, effect.hits ?? 1, power, echo, events)
    case 'zone':
      return castZone(b, skill, effect, power, echo, events)
    case 'shield':
      raiseShield(b, effect.ratio * scale)
      break
    case 'guard':
      b.safeUntil = Math.max(b.safeUntil, b.time + effect.seconds * scale)
      break
    case 'mend':
      castMend(b, effect, scale)
      break
    case 'boost':
      boost(b, 'crit', effect.value * scale, effect.seconds)
      break
    case 'thorns':
      b.thorns = { until: b.time + effect.seconds, power: effect.power * scale }
      break
    case 'fan':
      castFan(b, effect.power * scale, events)
      break
    case 'echo':
      castEcho(b, effect, scale)
      break
    case 'traps':
      show(hideTraps(b, unit, effect, scale), effect.radius)
      return
    case 'acorns': {
      const count = echo ? (skill.spent ?? b.acorns) : b.acorns
      if (count === 0) return
      if (!echo) {
        skill.spent = count
        b.acorns = 0
      }
      show(pourAcorns(b, unit, count, effect.power * scale, events))
      return
    }
  }
  show()
}

export function updateZones(b: Battle, events: BattleEvent[]): void {
  if (b.zones.length === 0) return
  b.zones = b.zones.filter((z) => z.until > b.time)
  for (const z of b.zones) {
    if (b.time < z.nextTick) continue
    z.nextTick += SKILL_TIMING.tickEvery
    const unit = ownerOf(b, z.unit)
    const by = { unit: z.unit, element: unit.element, crit: false }
    for (const e of b.enemies) {
      if (!onScreen(e) || distance(e, z) > z.radius + e.radius) continue
      damageEnemy(b, e, z.dps * SKILL_TIMING.tickEvery, by, events)
      if (z.slow) applyStatus(b, e, { kind: 'slow', duration: SKILL_TIMING.tickEvery * 1.2, value: z.slow }, unit, 1)
    }
  }
}

function ownerOf(b: Battle, id: UnitState['id']): UnitState {
  const unit = b.units.find((u) => u.id === id)
  if (!unit) throw new Error(`출전하지 않은 동료의 스킬: ${id}`)
  return unit
}

/** 한 번 때리고, 연타가 남았으면 잠시 뒤에 이어서 때린다. */
function strike(b: Battle, skill: SkillState, left: number, power: number, echo: boolean, events: BattleEvent[]): void {
  const effect = SKILLS[skill.id]!.effect as Damage
  const unit = ownerOf(b, skill.owner)
  const targets = pickTargets(b, unit, effect)
  if (targets.length === 0) return
  const scale = rankPower(skill.rank) * power
  const amount = attackOf(b, unit) * effect.power * scale * stored(b, skill, effect, echo)
  const center = effect.gather ? densest(targets, GATHER_RADIUS)[0]! : null
  const to = center && { x: center.x, y: center.y }
  events.push({
    type: 'skill', skill: skill.id, unit: unit.id, x: unit.x, y: unit.y, radius: effect.radius ?? 0,
    targets: targets.map(({ x, y }) => ({ x, y })), echo,
  })
  for (const e of targets) {
    damageEnemy(b, e, amount, { unit: unit.id, element: unit.element, crit: b.rng.next() < critOf(b, unit) }, events)
    if (effect.status) applyStatus(b, e, effect.status, unit, scale)
    if (effect.push) pushBack(e, effect.push)
    if (to) pull(e, to, effect.gather!)
  }
  if (effect.shield) raiseShield(b, effect.shield * scale)
  if (effect.heal || effect.healPerHit) {
    mend(b, b.wallMaxHp * ((effect.heal ?? 0) + (effect.healPerHit ?? 0) * targets.length) * scale)
  }
  if (effect.stash) stash(b, effect.stash)
  if (left > 1) b.strikes.push({ at: b.time + (effect.every ?? SKILL_TIMING.hitEvery), skill: skill.id, left: left - 1, power })
}

/** 모아 둔 도토리나 방어선이 받은 피해만큼 세지는 배수. 받은 피해는 쓰면 비운다. */
function stored(b: Battle, skill: SkillState, { perAcorn, soak }: Damage, echo: boolean): number {
  if (perAcorn) return 1 + perAcorn * b.acorns
  if (!soak) return 1
  const taken = echo ? (skill.spent ?? b.taken) : b.taken
  if (!echo) {
    skill.spent = taken
    b.taken = 0
  }
  return 1 + soak.per * Math.min(soak.max, taken / b.wallMaxHp)
}

/** 이미 더 큰 보호막이 있으면 그대로 둔다. */
function raiseShield(b: Battle, ratio: number): void {
  b.shield = Math.max(b.shield, b.wallMaxHp * ratio)
}

/** 모인 곳으로 끌어당긴다. 방어선 쪽으로는 당기지 않는다. */
function pull(e: Enemy, to: { x: number; y: number }, ratio: number): void {
  if (isAfloat(e)) return
  const rate = ratio * (e.role === 'normal' ? 1 : BOSS_CONTROL)
  e.x += (to.x - e.x) * rate
  e.y = Math.min(e.y, e.y + (to.y - e.y) * rate)
}

function castZone(b: Battle, skill: SkillState, effect: Extract<Effect, { type: 'zone' }>, power: number, echo: boolean, events: BattleEvent[]): void {
  const unit = ownerOf(b, skill.owner)
  const { x, y } = densest(targetsByWall(b), effect.radius)[0]!
  b.zones.push({
    id: b.nextId++, skill: skill.id, unit: unit.id, x, y, radius: effect.radius,
    dps: attackOf(b, unit) * effect.power * rankPower(skill.rank) * power, slow: effect.slow ?? 0,
    until: b.time + effect.duration, nextTick: b.time,
  })
  events.push({ type: 'skill', skill: skill.id, unit: unit.id, x: unit.x, y: unit.y, radius: effect.radius, targets: [{ x, y }], echo })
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
    case 'spread':
      return inSpread(all, unit, first, effect.radius!, effect.angle!)
    case 'front':
      return all.filter((e) => inFront(e, effect.depth!))
  }
}

const inFront = (e: Enemy, depth: number) => e.y >= FIELD.wallY - depth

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
export function onLine(all: Enemy[], from: { x: number; y: number }, to: Enemy, halfWidth: number): Enemy[] {
  const length = distance(from, to) || 1
  const ux = (to.x - from.x) / length
  const uy = (to.y - from.y) / length
  return all.filter((e) => {
    const dx = e.x - from.x
    const dy = e.y - from.y
    return dx * ux + dy * uy >= 0 && Math.abs(dx * uy - dy * ux) <= halfWidth + e.radius
  })
}

/** from에서 to 쪽으로 펼친 부채꼴 안의 적. angle은 반쪽 각도 */
function inSpread(all: Enemy[], from: { x: number; y: number }, to: Enemy, reach: number, angle: number): Enemy[] {
  const aim = Math.atan2(to.y - from.y, to.x - from.x)
  return all.filter((e) => distance(from, e) <= reach && Math.abs(Math.atan2(e.y - from.y, e.x - from.x) - aim) <= angle)
}
