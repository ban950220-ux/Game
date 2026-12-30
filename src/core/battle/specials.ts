import { FIELD, SPECIAL } from '../../data/balance'
import type { CompanionId } from '../types'
import { damageEnemy, distance, onScreen } from './combat'
import type { Battle, BattleEvent, Enemy, UnitState } from './types'

const OPEN = 3
const STRONG = 5

/** 특수 스킬이 열린 동료를 준다. 출전하지 않았거나 3성이 안 됐으면 없다. */
function holder(b: Battle, id: CompanionId): UnitState | undefined {
  return b.units.find((u) => u.id === id && u.star >= OPEN)
}

const valueFor = (unit: UnitState, [star3, star5]: readonly [number, number]) => (unit.star >= STRONG ? star5 : star3)

/** 부엉이 '얼음 결계': 방어선 앞에서의 속도 비율 */
export function wardFactor(b: Battle, e: Enemy): number {
  if (e.y < FIELD.wallY - SPECIAL.owl.depth) return 1
  const owl = holder(b, 'owl')
  return owl ? 1 - valueFor(owl, SPECIAL.owl.slow) : 1
}

/** 참새 '짹짹 신호': 팀 전체의 공격 속도 보너스 */
export function cheerSpeed(b: Battle): number {
  const sparrow = holder(b, 'sparrow')
  return sparrow ? valueFor(sparrow, SPECIAL.sparrow.speed) : 0
}

/** 두더지 '새싹 응원': 정해진 간격마다 방어선 회복 */
export function healWall(b: Battle, dt: number, events: BattleEvent[]): void {
  const { every, heal } = SPECIAL.mole
  if (Math.floor(b.time / every) === Math.floor((b.time - dt) / every)) return
  const mole = holder(b, 'mole')
  if (!mole) return
  b.wallHp = Math.min(b.wallMaxHp, b.wallHp + b.wallMaxHp * valueFor(mole, heal))
  events.push({ type: 'special', unit: 'mole', x: mole.x, y: mole.y, radius: 0 })
}

/** 병아리 '화끈한 마무리': 쓰러진 자리가 터진다 */
export function burstOnKill(b: Battle, dead: Enemy, events: BattleEvent[]): void {
  const chick = holder(b, 'chick')
  if (!chick || (dead.lastHitBy !== 'chick' && chick.star < STRONG)) return
  const { radius, power } = SPECIAL.chick
  events.push({ type: 'special', unit: 'chick', x: dead.x, y: dead.y, radius })
  for (const e of b.enemies) {
    if (!onScreen(e) || distance(e, dead) > radius) continue
    damageEnemy(b, e, chick.attack * b.buffs.attack * power, { unit: 'chick', element: chick.element, crit: false }, events)
  }
}

/** 길고양이 '아홉 목숨': 방어선이 무너질 때 한 번 버틴다. 버텼으면 true */
export function holdWall(b: Battle, events: BattleEvent[]): boolean {
  const cat = holder(b, 'cat')
  if (!cat || b.usedLife) return false
  b.usedLife = true
  b.safeUntil = b.time + SPECIAL.cat.safeFor
  b.wallHp = Math.max(1, b.wallMaxHp * valueFor(cat, SPECIAL.cat.heal))
  events.push({ type: 'special', unit: 'cat', x: cat.x, y: cat.y, radius: 0 })
  return true
}
