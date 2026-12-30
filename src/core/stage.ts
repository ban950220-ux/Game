import { BOSS_SHARDS, MAIN_BOSS } from '../data/balance'
import { ELEMENT_IDS } from '../data/elements'
import { ENEMY_KINDS } from '../data/enemies'
import type { BossId, StagePlan } from './battle/types'
import { createRng, type Rng } from './rng'
import type { Element } from './types'

const BEDROOM_STAGES = 10

/** 이번 판에 나올 적. 일반 적의 속성은 도전할 때마다 바뀐다. */
export function rollStage(stage: number, rng: Rng): StagePlan {
  const left = [...ELEMENT_IDS]
  const elements = Array.from({ length: 2 + rng.int(2) }, () => left.splice(rng.int(left.length), 1)[0]!)
  const boss = nextMainBoss(stage)
  return {
    stage,
    elements,
    midBoss: { kind: rng.pick(ENEMY_KINDS), element: rng.pick(elements) },
    mainBoss: boss.stage === stage ? { id: boss.id, element: boss.element } : null,
  }
}

/** 이번 스테이지부터 처음 만나는 메인 보스. 속성은 스테이지마다 고정이라 미리 보여줄 수 있다. */
export function nextMainBoss(stage: number): { stage: number; id: BossId; element: Element } {
  const order = Math.ceil(stage / MAIN_BOSS.every)
  const at = order * MAIN_BOSS.every
  const id = order % 2 === 1 ? 'five-more-minutes' : 'warm-blanket-king'
  if (at <= BEDROOM_STAGES) return { stage: at, id, element: id === 'five-more-minutes' ? 'water' : 'fire' }
  return { stage: at, id, element: createRng(at).pick(ELEMENT_IDS) }
}

export function stageName(stage: number): string {
  if (stage <= BEDROOM_STAGES) return `침실 1-${stage}`
  const n = stage - BEDROOM_STAGES - 1
  return `침실 어려움 ${Math.floor(n / BEDROOM_STAGES) + 1}-${(n % BEDROOM_STAGES) + 1}`
}

export const bossShards = (kind: 'mid' | 'main') => BOSS_SHARDS[kind]
