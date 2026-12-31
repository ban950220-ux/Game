import { BOSS_ACT, FIELD, MAIN_BOSS } from '../../data/balance'
import { ENEMIES } from '../../data/enemies'
import type { Battle, BattleEvent, Enemy, EnemyKind } from './types'
import { clampX, spawnEnemy } from './waves'

/** 쿠션이 막고 있는지. 막는 동안은 피해를 덜 받는다. */
export function isGuarded(e: Enemy): boolean {
  if (e.boss === 'cozy-sofa') return e.age % (BOSS_ACT.sofa.down + BOSS_ACT.sofa.up) >= BOSS_ACT.sofa.down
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

/** 돌진을 기다리거나 돌진하는 '심야 배달 대왕'의 속도 배수 */
export function bossPace(e: Enemy): number {
  if (e.boss !== 'night-rider') return 1
  const { every, warn, dash, pace } = BOSS_ACT.rider
  const left = every - (e.age % every)
  return left > warn + dash ? 1 : left > dash ? 0 : pace
}

/** 메인 보스마다 정해진 움직임을 한다. */
export function actBosses(b: Battle, dt: number, events: BattleEvent[]): void {
  for (const e of b.enemies.filter((e) => e.boss)) {
    /** every초마다 한 번, 처음은 first초에 */
    const due = (every: number, first = every) => {
      const ticks = Math.round((e.age - first) / dt)
      return ticks >= 0 && ticks % Math.round(every / dt) === 0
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
      case 'night-rider': {
        const { every, warn, dash } = BOSS_ACT.rider
        if (e.y < FIELD.wallY && due(every, every - warn - dash)) act()
        break
      }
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
