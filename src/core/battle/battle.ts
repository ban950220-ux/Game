import { COMBAT, FIELD, WAVE } from '../../data/balance'
import { ENEMIES } from '../../data/enemies'
import { elementMultiplier } from '../element'
import { createRng } from '../rng'
import type { Element, UnitId } from '../types'
import type { Battle, BattleEvent, BattleInput, Enemy, UnitState } from './types'
import { updateWaves } from './waves'

/** 전투는 항상 이 간격으로만 진행한다. */
export const STEPS_PER_SEC = 30
const DT = 1 / STEPS_PER_SEC

export function createBattle(input: BattleInput): Battle {
  let slot = 0
  return {
    status: 'running',
    plan: input.plan,
    rng: createRng(input.seed),
    nextId: 1,
    time: 0,
    wave: 0,
    nextWaveAt: 0,
    queue: [],
    wallHp: input.wallHp,
    wallMaxHp: input.wallHp,
    units: input.units.map((u) => ({
      ...u,
      x: u.id === 'dog' ? FIELD.dogX : FIELD.companionX[slot++ % FIELD.companionX.length]!,
      y: FIELD.unitY,
      cooldown: 0,
    })),
    enemies: [],
    shots: [],
  }
}

/** 1/30초 진행한다. 진행 중일 때만 움직인다. */
export function step(b: Battle): BattleEvent[] {
  if (b.status !== 'running') return []
  const events: BattleEvent[] = []
  b.time += DT
  updateWaves(b, events)
  moveEnemies(b, events)
  if (b.wallHp <= 0) {
    b.wallHp = 0
    b.status = 'lost'
    events.push({ type: 'lost' })
    return events
  }
  for (const unit of b.units) attackWith(b, unit, events)
  moveShots(b, events)
  removeDead(b, events)
  if (b.wave === WAVE.count && b.queue.length === 0 && b.enemies.length === 0) {
    b.status = 'won'
    events.push({ type: 'won' })
  }
  return events
}

function moveEnemies(b: Battle, events: BattleEvent[]): void {
  for (const e of b.enemies) {
    const def = ENEMIES[e.kind]
    e.age += DT
    const growth = Math.min(def.growMax ?? 1, 1 + (def.growPerSec ?? 0) * e.age)
    const maxHp = e.baseHp * growth
    e.hp += maxHp - e.maxHp
    e.maxHp = maxHp

    const stopY = def.stopY ?? FIELD.wallY
    e.y = Math.min(stopY, e.y + e.speed * DT)
    if (e.y < stopY) continue
    e.attackIn -= DT
    if (e.attackIn > 0) continue
    e.attackIn += COMBAT.enemyAttackEvery
    const damage = e.damage * growth
    b.wallHp -= damage
    events.push({ type: 'wall-hit', enemyId: e.id, damage, x: e.x, y: e.y })
  }
}

function attackWith(b: Battle, unit: UnitState, events: BattleEvent[]): void {
  unit.cooldown -= DT
  if (unit.cooldown > 0) return
  const target = nearestToWall(b)
  if (!target) {
    unit.cooldown = 0
    return
  }
  unit.cooldown += 1 / unit.attacksPerSec
  const { shotSpeed } = COMBAT
  const flight = Math.hypot(target.x - unit.x, target.y - unit.y) / shotSpeed
  const dx = target.x - unit.x
  const dy = target.y + target.speed * flight - unit.y
  const length = Math.hypot(dx, dy) || 1
  const crit = b.rng.next() < unit.critChance
  b.shots.push({
    id: b.nextId++,
    owner: unit.id,
    element: unit.element,
    x: unit.x,
    y: unit.y,
    vx: (dx / length) * shotSpeed,
    vy: (dy / length) * shotSpeed,
    damage: unit.attack,
    crit,
  })
  events.push({ type: 'shoot', unit: unit.id })
}

/** 화면에 들어온 적 중 방어선에 가장 가까운 적. */
function nearestToWall(b: Battle): Enemy | undefined {
  let best: Enemy | undefined
  for (const e of b.enemies) if (e.hp > 0 && e.y >= 0 && (!best || e.y > best.y)) best = e
  return best
}

function moveShots(b: Battle, events: BattleEvent[]): void {
  b.shots = b.shots.filter((s) => {
    s.x += s.vx * DT
    s.y += s.vy * DT
    const target = b.enemies.find(
      (e) => e.hp > 0 && Math.hypot(e.x - s.x, e.y - s.y) <= e.radius + COMBAT.shotRadius,
    )
    if (target) {
      damageEnemy(b, target, s.damage, { unit: s.owner, element: s.element, crit: s.crit }, events)
      return false
    }
    return s.x > 0 && s.x < FIELD.width && s.y > FIELD.spawnY
  })
}

function damageEnemy(
  _b: Battle,
  e: Enemy,
  amount: number,
  by: { unit: UnitId; element: Element | null; crit: boolean },
  events: BattleEvent[],
): void {
  const multiplier = elementMultiplier(by.element, e.element)
  const damage = amount * multiplier * (by.crit ? COMBAT.critMultiplier : 1)
  e.hp -= damage
  events.push({ type: 'hit', enemyId: e.id, unit: by.unit, damage, crit: by.crit, multiplier, x: e.x, y: e.y })
}

function removeDead(b: Battle, events: BattleEvent[]): void {
  if (!b.enemies.some((e) => e.hp <= 0)) return
  b.enemies = b.enemies.filter((e) => {
    if (e.hp > 0) return true
    events.push({ type: 'kill', enemyId: e.id, kind: e.kind, role: e.role, x: e.x, y: e.y })
    return false
  })
}
