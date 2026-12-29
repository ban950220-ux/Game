import type { Element, UnitId } from '../types'
import type { Rng } from '../rng'

export type EnemyKind = 'blanket' | 'dust' | 'ramen' | 'bug'
export type BossId = 'five-more-minutes' | 'warm-blanket-king'
export type EnemyRole = 'normal' | 'midBoss' | 'mainBoss'

export interface StagePlan {
  stage: number
  elements: Element[]
  midBoss: { kind: EnemyKind; element: Element }
  mainBoss: { id: BossId; element: Element } | null
}

export interface UnitStats {
  id: UnitId
  element: Element | null
  attack: number
  attacksPerSec: number
  critChance: number
  level: number
  star: number
  skills: string[]
}

export interface BattleInput {
  seed: number
  plan: StagePlan
  units: UnitStats[]
  wallHp: number
  rerolls: number
}

export interface Enemy {
  id: number
  kind: EnemyKind
  role: EnemyRole
  element: Element
  x: number
  y: number
  hp: number
  maxHp: number
  /** 자라기 전 최대 체력 */
  baseHp: number
  speed: number
  /** 방어선을 한 번 때릴 때의 피해 */
  damage: number
  radius: number
  age: number
  attackIn: number
}

export interface UnitState extends UnitStats {
  x: number
  y: number
  cooldown: number
}

export interface Shot {
  id: number
  owner: UnitId
  element: Element | null
  x: number
  y: number
  vx: number
  vy: number
  damage: number
  crit: boolean
}

export interface QueuedSpawn {
  at: number
  kind: EnemyKind
  element: Element
  role: EnemyRole
  x: number
}

export type BattleStatus = 'running' | 'choosing' | 'won' | 'lost'

export interface Battle {
  status: BattleStatus
  plan: StagePlan
  rng: Rng
  nextId: number
  time: number
  wave: number
  nextWaveAt: number
  queue: QueuedSpawn[]
  wallHp: number
  wallMaxHp: number
  units: UnitState[]
  enemies: Enemy[]
  shots: Shot[]
}

export type BattleEvent =
  | { type: 'wave'; wave: number }
  | { type: 'spawn'; enemyId: number; kind: EnemyKind; role: EnemyRole; element: Element; wave: number }
  | { type: 'shoot'; unit: UnitId }
  | { type: 'hit'; enemyId: number; unit: UnitId; damage: number; crit: boolean; multiplier: number; x: number; y: number }
  | { type: 'kill'; enemyId: number; kind: EnemyKind; role: EnemyRole; x: number; y: number }
  | { type: 'wall-hit'; enemyId: number; damage: number; x: number; y: number }
  | { type: 'won' }
  | { type: 'lost' }
