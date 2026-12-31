import { BOSS_ACT, BOSS_CONTROL, FIELD, GUARD, MAIN_BOSS } from '../../data/balance'
import { ENEMIES } from '../../data/enemies'
import { distance, isDisabled, onScreen, speedFactor } from './combat'
import { pressBack } from './pads'
import { slipFactor } from './specials'
import { prick } from './tricks'
import type { Battle, BattleEvent, Enemy, EnemyKind, UnitState } from './types'
import { clampX, spawnEnemy } from './waves'

/** 쿠션이 막고 있는지. 막는 동안은 피해를 덜 받는다. */
export function isGuarded(e: Enemy): boolean {
  if (e.boss === 'cozy-sofa') return e.age % (BOSS_ACT.sofa.down + BOSS_ACT.sofa.up) >= BOSS_ACT.sofa.down
  if (e.boss === 'lazy-king') return e.acts === 1
  const { guardUntil } = ENEMIES[e.kind]
  return guardUntil !== undefined && e.hp > e.maxHp * guardUntil
}

/** 작심삼일의 지나간 날. 화면에 들어온 날이 0이고, 사흘이 지나면 3에서 멈춘다 */
export const daysPassed = (e: Enemy) => (e.boss === 'three-days' ? e.acts : 0)

/** 받는 피해의 비율 */
export function damageRate(e: Enemy): number {
  if (e.boss === 'three-days') return BOSS_ACT.days.rate[daysPassed(e)]!
  return isGuarded(e) ? GUARD : 1
}

/** 떠 있어서 밀리지도, 묶이지도, 끌려오지도 않는다 */
export const isAfloat = (e: Enemy) => e.boss === 'rainy-day'

/** 여기까지만 내려와서 공격한다 */
export const stopLine = (e: Enemy) => (e.boss === 'rainy-day' ? BOSS_ACT.rain.stopY : (ENEMIES[e.kind].stopY ?? FIELD.wallY))

/** 종이공은 맞으면 옆으로 튕긴다. 벽 가까이에서는 안쪽으로 간다. */
export function hopAside(b: Battle, e: Enemy): void {
  const { hop } = ENEMIES[e.kind]
  if (!hop || e.hp <= 0 || b.time < e.readyAt || speedFactor(e) === 0) return
  const side = e.x - hop.distance < FIELD.spawnLeft ? 1 : e.x + hop.distance > FIELD.spawnRight ? -1 : b.rng.next() < 0.5 ? 1 : -1
  e.toX = e.x + side * hop.distance
  e.readyAt = b.time + hop.rest
}

/** 튕긴 종이공을 옆으로 옮긴다. */
export function slide(e: Enemy, dt: number): void {
  const { hop } = ENEMIES[e.kind]
  if (!hop || e.toX === null) return
  const step = hop.speed * speedFactor(e) * dt
  if (Math.abs(e.toX - e.x) <= step) [e.x, e.toX] = [e.toX, null]
  else e.x += Math.sign(e.toX - e.x) * step
}

/** 졸린 책은 곁에 다친 적이 있으면 펼쳐서 기운을 채워 준다. 졸린 책끼리도 채우면 아무도 쓰러지지 않아 판이 끝나지 않는다. */
export function mendFoes(b: Battle, events: BattleEvent[]): void {
  for (const e of b.enemies) {
    const { mend } = ENEMIES[e.kind]
    if (!mend || !onScreen(e) || b.time < e.readyAt || isDisabled(e)) continue
    const hurt = b.enemies.filter((t) => !ENEMIES[t.kind].mend && t.hp > 0 && t.hp < t.maxHp && distance(t, e) <= mend.radius)
    if (hurt.length === 0) continue
    for (const t of hurt) t.hp = Math.min(t.maxHp, t.hp + e.maxHp * mend.value)
    e.readyAt = b.time + mend.every
    events.push({ type: 'foe-act', enemyId: e.id, kind: e.kind, x: e.x, y: e.y, radius: mend.radius })
  }
}

/** 신발 한 짝이 쓰러지면 남은 짝이 화를 낸다. */
export function enrageMate(b: Battle, dead: Enemy, events: BattleEvent[]): void {
  const mate = dead.pair === null ? undefined : b.enemies.find((e) => e.pair === dead.pair && e.hp > 0)
  if (!mate) return
  mate.angry = true
  events.push({ type: 'foe-act', enemyId: mate.id, kind: mate.kind, x: mate.x, y: mate.y, radius: 0 })
}

/** 화난 신발의 속도 배수. 중간 보스는 덜 빨라진다. */
export function angerFactor(e: Enemy): number {
  if (!e.angry) return 1
  return 1 + (ENEMIES[e.kind].anger! - 1) * (e.role === 'normal' ? 1 : BOSS_CONTROL)
}

/** 곁의 적을 빠르게 하는 리모컨 유령들 */
export const hasteSources = (b: Battle) => b.enemies.filter((e) => e.hp > 0 && ENEMIES[e.kind].haste)

/** 리모컨 유령 곁에서의 속도 배수. 여럿이 겹쳐도 한 번만 붙는다. */
export function hasteFactor(sources: Enemy[], e: Enemy): number {
  let factor = 1
  for (const s of sources) {
    const { radius, value } = ENEMIES[s.kind].haste!
    if (s !== e && Math.hypot(s.x - e.x, s.y - e.y) <= radius) factor = Math.max(factor, 1 + value)
  }
  return factor
}

/** 설거지 탑은 쓰러진 자리에 접시를 남긴다. */
export function splitOnDeath(b: Battle, dead: Enemy): void {
  const count = ENEMIES[dead.kind].split ?? 0
  for (let i = 0; i < count; i++) {
    const side = i - (count - 1) / 2
    spawnEnemy(b, { kind: 'plate', element: dead.element, x: clampX(dead.x + side * dead.radius * 1.4), y: dead.y })
  }
}

/** 돌진하는 보스의 박자와, 그 박자를 세기 시작한 뒤로 지난 시간. 돌진하지 않으면 null */
export function dashOf(e: Enemy): (typeof BOSS_ACT.rider & { clock: number }) | null {
  if (e.boss === 'night-rider') return { ...BOSS_ACT.rider, clock: e.age }
  return e.boss === 'lazy-king' && e.acts === 2 ? { ...BOSS_ACT.king.dash, clock: e.age - e.since } : null
}

/** 돌진을 기다리거나 돌진하는 보스의 속도 배수 */
export function bossPace(e: Enemy): number {
  const beat = dashOf(e)
  if (!beat) return 1
  const left = beat.every - (beat.clock % beat.every)
  return left > beat.warn + beat.dash ? 1 : left > beat.dash ? 0 : beat.pace
}

/** 방어선을 때린다. 보호막이 먼저 깎이고, 버티는 동안은 깎이지 않는다. */
export function strikeWall(b: Battle, e: Enemy, damage: number, x: number, events: BattleEvent[]): void {
  prick(b, e, events)
  pressBack(b, e, events)
  if (b.time < b.safeUntil) return
  b.taken += damage
  const blocked = Math.min(b.shield, damage)
  b.shield -= blocked
  b.wallHp -= damage - blocked
  events.push({ type: 'wall-hit', enemyId: e.id, damage, x, y: e.y })
}

/** 하품이 옮아 자고 있는지 */
export const isAsleep = (b: Battle, u: UnitState) => u.nap !== null && b.time >= u.nap.from

/** 다 잔 동료를 깨우고, 잠들기 전에 하품이 끊겼으면 재우지 않는다. */
export function updateNaps(b: Battle): void {
  for (const u of b.units) {
    if (!u.nap) continue
    const yawner = b.enemies.find((e) => e.id === u.nap!.by && e.hp > 0)
    if (b.time >= u.nap.until || (!isAsleep(b, u) && (!yawner || isDisabled(yawner)))) u.nap = null
  }
}

/** 메인 보스마다 정해진 움직임을 한다. */
export function actBosses(b: Battle, dt: number, events: BattleEvent[]): void {
  for (const e of b.enemies.filter((e) => e.boss && e.hp > 0)) {
    /** every초마다 한 번, 처음은 first초에 */
    const due = (every: number, first = every) => {
      const ticks = Math.round((e.age - first) / dt)
      return ticks >= 0 && ticks % Math.round(every / dt) === 0
    }
    const dashing = () => {
      const beat = dashOf(e)!
      const ticks = Math.round((beat.clock - (beat.every - beat.warn - beat.dash)) / dt)
      if (e.y < FIELD.wallY && ticks >= 0 && ticks % Math.round(beat.every / dt) === 0) act()
    }
    const act = () => events.push({ type: 'boss-act', enemyId: e.id, boss: e.boss!, x: e.x, y: e.y })
    switch (e.boss) {
      case 'warm-blanket-king':
        if (due(MAIN_BOSS.summonEvery)) spill(b, e, 'dust', MAIN_BOSS.summonCount)
        break
      case 'do-it-later': {
        const { at, plates } = BOSS_ACT.later
        const passed = at.filter((ratio) => e.hp <= e.maxHp * ratio).length
        if (passed <= e.acts) break
        spill(b, e, 'plate', plates * (passed - e.acts))
        e.acts = passed
        act()
        break
      }
      case 'night-rider':
        dashing()
        break
      case 'one-more-episode': {
        const { every, heal, max } = BOSS_ACT.episode
        if (e.acts >= max || e.hp > e.maxHp * (1 - heal) || !due(every)) break
        e.hp += e.maxHp * heal
        e.acts++
        act()
        break
      }
      case 'cozy-sofa': {
        const { down, up } = BOSS_ACT.sofa
        if (due(down + up, down)) act()
        break
      }
      case 'three-days': {
        const { every, rate } = BOSS_ACT.days
        if (e.y < FIELD.sightY) e.since = e.age
        const day = Math.min(rate.length - 1, Math.floor((e.age - e.since) / every + 1e-6))
        if (day === e.acts) break
        e.acts = day
        act()
        break
      }
      case 'sleepy-tome': {
        const { every, warn, nap } = BOSS_ACT.tome
        if (!onScreen(e) || isDisabled(e) || b.time < e.readyAt) break
        e.readyAt = b.time + every
        const awake = b.units.filter((u) => u.id !== 'dog' && !u.nap)
        if (awake.length === 0) break
        b.rng.pick(awake).nap = { from: b.time + warn, until: b.time + warn + nap, by: e.id }
        act()
        break
      }
      case 'rainy-day': {
        const { every, warn, power } = BOSS_ACT.rain
        if (e.y < stopLine(e)) break
        if (isDisabled(e)) e.toX = null
        else if (b.time < e.readyAt) break
        else if (e.toX === null) {
          e.toX = FIELD.spawnLeft + b.rng.next() * (FIELD.spawnRight - FIELD.spawnLeft)
          e.readyAt = b.time + warn
          act()
        } else {
          strikeWall(b, e, e.damage * power, e.toX, events)
          e.toX = null
          e.readyAt = b.time + (every - warn) * slipFactor(b)
        }
        break
      }
      case 'lazy-king': {
        const { at, summon } = BOSS_ACT.king
        const passed = at.filter((ratio) => e.hp <= e.maxHp * ratio).length
        if (passed > e.acts) {
          e.acts = passed
          e.since = e.age
          act()
        }
        if (e.acts === 0 && due(summon.every)) spill(b, e, 'dust', summon.count)
        if (e.acts === 2) dashing()
      }
    }
  }
}

/** 보스 앞에 작은 적을 늘어놓는다. */
function spill(b: Battle, boss: Enemy, kind: EnemyKind, count: number): void {
  for (let i = 0; i < count; i++) {
    const side = count === 1 ? 0 : (i / (count - 1)) * 2 - 1
    spawnEnemy(b, { kind, element: boss.element, x: clampX(boss.x + side * boss.radius), y: boss.y + boss.radius * 0.6 })
  }
}
