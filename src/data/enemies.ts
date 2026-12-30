import type { BossId, EnemyKind } from '../core/battle/types'
import { ENEMY } from './balance'

export interface EnemyDef {
  name: string
  hp: number
  speed: number
  damage: number
  radius: number
  /** 한 번에 나오는 수 */
  pack: number
  weight: number
  xp: number
  /** 살아 있는 동안 커지는 적 */
  growPerSec?: number
  growMax?: number
  /** 이 높이에서 멈춰 멀리서 공격하는 적 */
  stopY?: number
}

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  blanket: { name: '이불 유령', ...ENEMY.blanket },
  dust: { name: '먼지 뭉치', ...ENEMY.dust },
  ramen: { name: '야식 괴물', ...ENEMY.ramen },
  bug: { name: '알림 벌레', ...ENEMY.bug },
}

export const BOSSES: Record<BossId, { name: string; desc: string }> = {
  'five-more-minutes': { name: '5분만 더', desc: '쓰러뜨려도 한 번 다시 일어나요' },
  'warm-blanket-king': { name: '뜨끈한 이불 대왕', desc: '먼지 뭉치를 계속 불러요' },
}

export const ENEMY_KINDS = Object.keys(ENEMIES) as EnemyKind[]
