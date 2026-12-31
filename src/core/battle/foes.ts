import { ENEMIES } from '../../data/enemies'
import type { Battle, Enemy } from './types'
import { clampX, spawnEnemy } from './waves'

/** 쿠션이 막고 있는지. 막는 동안은 피해를 덜 받는다. */
export function isGuarded(e: Enemy): boolean {
  const { guardUntil } = ENEMIES[e.kind]
  return guardUntil !== undefined && e.hp > e.maxHp * guardUntil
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
