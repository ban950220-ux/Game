import { BOSS_CONTROL, COMBAT, FIELD, SKILL_TIMING, SPECIAL } from '../../data/balance'
import { SKILLS, type PassiveStat } from '../../data/companions'
import { elementMultiplier } from '../element'
import type { Element, UnitId } from '../types'
import { damageRate, hopAside, isAfloat } from './foes'
import { grit } from './specials'
import { kindle, popEmber } from './tricks'
import type { Battle, BattleEvent, Boost, Enemy, StatusKind, UnitState } from './types'

export interface Source {
  unit: UnitId
  element: Element | null
  crit: boolean
}

export function damageEnemy(b: Battle, e: Enemy, amount: number, by: Source, events: BattleEvent[]): void {
  if (e.hp <= 0) return
  const multiplier = elementMultiplier(by.element, e.element)
  if (e.blocks > 0) {
    e.blocks--
    events.push({ type: 'hit', enemyId: e.id, unit: by.unit, damage: 0, crit: false, multiplier, guarded: false, blocked: true, x: e.x, y: e.y })
    return
  }
  const boss = e.role === 'normal' ? 1 : 1 + passiveTotal(b, 'bossDamage')
  const frozen = isFrozen(e) ? 1 + passiveTotal(b, 'frozenDamage') : 1
  // 여럿이 표시해도 가장 큰 것만 듣는다
  const marked = 1 + e.statuses.reduce((max, s) => (s.kind === 'mark' ? Math.max(max, s.value) : max), 0)
  const rate = damageRate(e)
  const damage = amount * multiplier * boss * frozen * marked * rate * (by.crit ? COMBAT.critMultiplier : 1)
  e.hp -= damage
  e.lastHitBy = by.unit
  events.push({ type: 'hit', enemyId: e.id, unit: by.unit, damage, crit: by.crit, multiplier, guarded: rate < 1, blocked: false, x: e.x, y: e.y })
  hopAside(b, e)
  if (by.unit === 'worm') underline(b, e)
}

/** 책벌레 '밑줄 긋기': 3성부터 책벌레가 맞힌 적은 피해를 더 받고, 5성은 보스에게 두 배다. */
function underline(b: Battle, e: Enemy): void {
  const worm = b.units.find((u) => u.id === 'worm')
  if (!worm || worm.star < 3) return
  const { mark, duration, bossRate } = SPECIAL.worm
  const value = mark * (worm.star >= 5 && e.role !== 'normal' ? bossRate : 1)
  applyStatus(b, e, { kind: 'mark', duration, value }, worm, 1)
}

/** 이번 판에 얻은 지속 능력의 합. owner를 주면 그 동료가 가진 것만 더한다. */
export function passiveTotal(b: Battle, stat: PassiveStat, owner?: UnitId): number {
  let total = 0
  for (const s of b.skills) {
    const effect = SKILLS[s.id]!.effect
    if (effect.type === 'passive' && effect.stat === stat && (!owner || s.owner === owner)) total += effect.value * s.rank
  }
  return total
}

export function applyStatus(
  b: Battle, e: Enemy, status: { kind: StatusKind; duration: number; value?: number }, unit: UnitState, scale: number,
): void {
  const control = e.role === 'normal' ? 1 : BOSS_CONTROL
  const { kind, value = 0 } = status
  if (kind === 'root' && isAfloat(e)) return
  const hurts = kind === 'burn' || kind === 'ember'
  const holdsBack = !hurts && kind !== 'mark'
  const next = {
    kind,
    until: b.time + status.duration * (holdsBack ? control : 1),
    value: hurts ? value * attackOf(b, unit) * scale : value,
    unit: unit.id,
    element: unit.element,
    nextTick: b.time + SKILL_TIMING.tickEvery,
  }
  if (kind === 'ember') return kindle(b, e, next)
  const old = e.statuses.find((s) => s.kind === kind && s.unit === unit.id)
  if (old) Object.assign(old, next, { nextTick: old.nextTick })
  else e.statuses.push(next)
}

/** 위로 밀어낸다. 화면 밖으로는 나가지 않고, 보스는 덜 밀린다. */
export function pushBack(e: Enemy, by: number): void {
  if (isAfloat(e)) return
  e.y = Math.min(e.y, Math.max(FIELD.sightY, e.y - by * (e.role === 'normal' ? 1 : BOSS_CONTROL)))
}

/** 이번 판에 붙은 것까지 더한 공격력 */
export const attackOf = (b: Battle, unit: UnitState) => unit.attack * b.buffs.attack * grit(b)

/** 잠시 붙은 효과 가운데 가장 큰 것 */
export const boostOf = (b: Battle, stat: Boost['stat']) =>
  b.boosts.reduce((max, x) => (x.stat === stat && x.until > b.time ? Math.max(max, x.value) : max), 0)

export const critOf = (b: Battle, unit: UnitState) => unit.critChance + boostOf(b, 'crit')

/** 끝난 상태를 지우고 지속 피해를 준다. 불씨는 끝날 때 터진다. */
export function updateStatuses(b: Battle, events: BattleEvent[]): void {
  for (const e of b.enemies) {
    if (e.statuses.length === 0) continue
    for (const s of e.statuses) {
      if (s.kind !== 'burn' || b.time < s.nextTick) continue
      s.nextTick += SKILL_TIMING.tickEvery
      damageEnemy(b, e, s.value * SKILL_TIMING.tickEvery, { ...s, crit: false }, events)
    }
    const ended = e.statuses.filter((s) => s.kind === 'ember' && s.until <= b.time)
    e.statuses = e.statuses.filter((s) => s.until > b.time)
    for (const s of ended) popEmber(b, e, s, 1, events)
  }
}

const isFrozen = (e: Enemy) => e.statuses.some((s) => s.kind === 'freeze')

const HELD: StatusKind[] = ['freeze', 'stun', 'sleep', 'bubble']
/** 얼거나 기절하거나 잠들거나 방울에 갇히면 움직이지도 때리지도 못한다. */
export const isDisabled = (e: Enemy) => e.statuses.some((s) => HELD.includes(s.kind))

/** 움직이지 못하면 0, 느려지면 그만큼 줄어든 속도 비율. */
export function speedFactor(e: Enemy): number {
  if (isDisabled(e)) return 0
  let factor = 1
  for (const s of e.statuses) {
    if (s.kind === 'root') return 0
    if (s.kind === 'slow') factor = Math.min(factor, 1 - s.value)
  }
  return factor
}

export const onScreen = (e: Enemy) => e.hp > 0 && e.y >= FIELD.sightY

/** 화면에 들어온 적을 방어선에 가까운 순서로 준다. */
export function targetsByWall(b: Battle): Enemy[] {
  return b.enemies.filter(onScreen).sort((p, q) => q.y - p.y || p.id - q.id)
}

export const distance = (p: { x: number; y: number }, q: { x: number; y: number }) => Math.hypot(p.x - q.x, p.y - q.y)

export const inField = (x: number, y: number) => x > 0 && x < FIELD.width && y > FIELD.spawnY
