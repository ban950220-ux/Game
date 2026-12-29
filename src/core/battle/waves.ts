import { COMBAT, ENEMY_DAMAGE, ENEMY_HP, FIELD, MID_BOSS, WAVE } from '../../data/balance'
import { ENEMIES, ENEMY_KINDS } from '../../data/enemies'
import type { Element } from '../types'
import type { Battle, BattleEvent, Enemy, EnemyKind, EnemyRole, QueuedSpawn } from './types'

export function spawnEnemy(
  b: Battle,
  o: { kind: EnemyKind; element: Element; role?: EnemyRole; x?: number; y?: number },
): Enemy {
  const def = ENEMIES[o.kind]
  const boss = o.role === 'midBoss'
  const stage = b.plan.stage - 1
  const hp =
    ENEMY_HP.base * ENEMY_HP.perStage ** stage * (1 + ENEMY_HP.perWave * (b.wave - 1)) * (boss ? MID_BOSS.hp : def.hp)
  const enemy: Enemy = {
    id: b.nextId++,
    kind: o.kind,
    role: o.role ?? 'normal',
    element: o.element,
    x: o.x ?? FIELD.width / 2,
    y: o.y ?? FIELD.spawnY,
    hp,
    maxHp: hp,
    baseHp: hp,
    speed: def.speed * (boss ? MID_BOSS.speed : 1),
    damage: def.damage * COMBAT.enemyAttackEvery * ENEMY_DAMAGE.perStage ** stage * (boss ? MID_BOSS.damage : 1),
    radius: def.radius * (boss ? MID_BOSS.size : 1),
    age: 0,
    attackIn: COMBAT.enemyAttackEvery,
    statuses: [],
  }
  b.enemies.push(enemy)
  return enemy
}

/** 때가 됐으면 다음 웨이브를 시작하고, 차례가 된 적을 내보낸다. */
export function updateWaves(b: Battle, events: BattleEvent[]): void {
  if (b.wave < WAVE.count) {
    const cleared = b.wave > 0 && b.queue.length === 0 && b.enemies.length === 0
    if (cleared) b.nextWaveAt = Math.min(b.nextWaveAt, b.time + WAVE.gapAfterClear)
    if (b.time >= b.nextWaveAt) {
      b.wave++
      b.nextWaveAt = b.time + WAVE.every
      b.queue.push(...planWave(b))
      b.queue.sort((p, q) => p.at - q.at)
      events.push({ type: 'wave', wave: b.wave })
    }
  }
  while (b.queue[0] && b.queue[0].at <= b.time) {
    const next = b.queue.shift()!
    const enemy = spawnEnemy(b, next)
    events.push({
      type: 'spawn', enemyId: enemy.id, kind: enemy.kind, role: enemy.role, element: enemy.element, wave: b.wave,
    })
  }
}

function planWave(b: Battle): QueuedSpawn[] {
  const { rng, plan, wave } = b
  const isMidBoss = wave === WAVE.midBossWave
  const isLast = wave === WAVE.count && !plan.mainBoss
  let budget = WAVE.budget + WAVE.budgetPerWave * (wave - 1)
  if (isMidBoss) budget *= WAVE.midBossBudget
  if (isLast) budget *= WAVE.lastBudget

  const groups: EnemyKind[] = []
  const add = (kind: EnemyKind) => {
    groups.push(kind)
    budget -= ENEMIES[kind].hp * ENEMIES[kind].pack
  }
  if (isLast) {
    const rest = budget * (1 - WAVE.lastDustShare)
    while (budget > rest) add('dust')
  }
  while (budget > 0) add(rng.weighted(ENEMY_KINDS.map((k) => [k, ENEMIES[k].weight] as const)))

  const spawns: QueuedSpawn[] = groups.flatMap((kind, i) => {
    const def = ENEMIES[kind]
    const at = b.time + (WAVE.spawnSpan * i) / groups.length
    const element = rng.pick(plan.elements)
    const x = FIELD.spawnLeft + rng.next() * (FIELD.spawnRight - FIELD.spawnLeft)
    return Array.from({ length: def.pack }, (_, n) => ({
      at: at + n * 0.25,
      kind,
      element,
      role: 'normal' as const,
      x: def.pack === 1 ? x : clampX(x + (rng.next() - 0.5) * def.radius * def.pack * 2),
    }))
  })
  if (isMidBoss) spawns.push({ at: b.time, ...plan.midBoss, role: 'midBoss', x: FIELD.width / 2 })
  return spawns
}

const clampX = (x: number) => Math.min(FIELD.spawnRight, Math.max(FIELD.spawnLeft, x))
