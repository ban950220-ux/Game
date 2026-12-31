import { BOSS_ACT, COMBAT, DIFFICULTY, ENEMY_DAMAGE, ENEMY_HP, FIELD, MAIN_BOSS, MID_BOSS, WAVE } from '../../data/balance'
import { ENEMIES, guardRate, toughness } from '../../data/enemies'
import { PLACES } from '../../data/places'
import { placeAt } from '../stage'
import type { Element } from '../types'
import type { Battle, BattleEvent, BossId, Enemy, EnemyKind, EnemyRole, QueuedSpawn } from './types'

export function spawnEnemy(
  b: Battle,
  o: { kind: EnemyKind; element: Element; role?: EnemyRole; boss?: BossId; x?: number; y?: number; pair?: number },
): Enemy {
  const def = ENEMIES[o.kind]
  const boss = o.role === 'midBoss' ? MID_BOSS : o.role === 'mainBoss' ? MAIN_BOSS : null
  const stage = b.plan.stage - 1
  // 보스의 체력은 종류와 상관없이 같다. 쿠션이 막는 몫은 미리 뺀다
  const rate = boss ? boss.hp / guardRate(o.kind) : def.hp
  const hp = DIFFICULTY * ENEMY_HP.base * ENEMY_HP.perStage ** stage * (1 + ENEMY_HP.perWave * (b.wave - 1)) * rate
  const enemy: Enemy = {
    id: b.nextId++,
    kind: o.kind,
    role: o.role ?? 'normal',
    boss: o.boss ?? null,
    acts: 0,
    element: o.element,
    x: o.x ?? FIELD.width / 2,
    y: o.y ?? FIELD.spawnY,
    hp,
    maxHp: hp,
    baseHp: hp,
    speed: def.speed * (boss?.speed ?? 1),
    damage: DIFFICULTY * def.damage * COMBAT.enemyAttackEvery * ENEMY_DAMAGE.perStage ** stage * (boss?.damage ?? 1),
    radius: o.role === 'mainBoss' ? MAIN_BOSS.radius : def.radius * (o.role === 'midBoss' ? MID_BOSS.size : 1),
    age: 0,
    attackIn: COMBAT.enemyAttackEvery,
    statuses: [],
    lastHitBy: null,
    readyAt: b.time + (o.boss === 'sleepy-tome' ? BOSS_ACT.tome.every : def.mend?.every ?? 0),
    toX: null,
    blocks: (o.role === 'midBoss' ? def.midBlocks : def.blocks) ?? 0,
    pair: o.pair ?? null,
    angry: false,
    since: 0,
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
      type: 'spawn', enemyId: enemy.id, kind: enemy.kind, role: enemy.role, boss: enemy.boss, element: enemy.element,
      wave: b.wave,
    })
  }
}

function planWave(b: Battle): QueuedSpawn[] {
  const { rng, plan, wave } = b
  const { enemies, horde } = PLACES[placeAt(plan.stage).id]
  const isMidBoss = wave === WAVE.midBossWave
  const mainBoss = wave === WAVE.count ? plan.mainBoss : null
  const isLast = wave === WAVE.count && !mainBoss
  let budget = WAVE.budget + WAVE.budgetPerWave * (wave - 1)
  if (isMidBoss) budget *= WAVE.midBossBudget
  if (isLast) budget *= WAVE.lastBudget
  if (mainBoss) budget *= MAIN_BOSS.budget

  const groups: EnemyKind[] = []
  const add = (kind: EnemyKind) => {
    groups.push(kind)
    budget -= toughness(kind) * ENEMIES[kind].pack
  }
  if (isLast) {
    const rest = budget * (1 - WAVE.hordeShare[horde])
    while (budget > rest) add(horde)
  }
  while (budget > 0) add(rng.weighted(enemies.map((k) => [k, ENEMIES[k].weight] as const)))

  const spawns: QueuedSpawn[] = groups.flatMap((kind, i) => {
    const def = ENEMIES[kind]
    const at = b.time + (WAVE.spawnSpan * i) / groups.length
    const element = rng.pick(plan.elements)
    const x = FIELD.spawnLeft + rng.next() * (FIELD.spawnRight - FIELD.spawnLeft)
    const pair = def.anger ? { pair: b.nextId++ } : {}
    return Array.from({ length: def.pack }, (_, n) => ({
      ...pair,
      at: at + n * 0.25,
      kind,
      element,
      role: 'normal' as const,
      x: def.pack === 1 ? x : clampX(x + (rng.next() - 0.5) * def.radius * def.pack * 2),
    }))
  })
  if (isMidBoss) {
    const boss = { at: b.time, ...plan.midBoss, role: 'midBoss' as const, x: FIELD.width / 2 }
    // 짝이 있는 적은 중간 보스가 되어도 작은 짝을 데리고 나온다
    if (ENEMIES[boss.kind].anger) {
      const pair = b.nextId++
      spawns.push({ ...boss, pair }, { ...boss, pair, role: 'normal', x: clampX(boss.x + ENEMIES[boss.kind].radius * 4) })
    } else spawns.push(boss)
  }
  if (mainBoss) {
    const { id: boss, element } = mainBoss
    spawns.push({ at: b.time, kind: 'blanket', element, role: 'mainBoss', boss, x: FIELD.width / 2 })
  }
  return spawns
}

export const clampX = (x: number) => Math.min(FIELD.spawnRight, Math.max(FIELD.spawnLeft, x))
