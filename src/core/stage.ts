import { BOSS_SHARDS, MAIN_BOSS, PLACE_STAGES } from '../data/balance'
import { ELEMENT_IDS } from '../data/elements'
import { PLACE_IDS, PLACES, type PlaceId } from '../data/places'
import type { BossId, EnemyKind, StagePlan } from './battle/types'
import { createRng, type Rng } from './rng'
import type { Element } from './types'

/** 모든 장소를 한 바퀴 도는 데 걸리는 스테이지 수 */
const ROUND = PLACE_STAGES * PLACE_IDS.length

/** 이 스테이지가 있는 곳. hard는 몇 번째 어려움인지(처음은 0), step은 그 장소에서 몇 번째인지(1부터) */
export function placeAt(stage: number): { id: PlaceId; hard: number; step: number } {
  const n = stage - 1
  return {
    id: PLACE_IDS[Math.floor(n / PLACE_STAGES) % PLACE_IDS.length]!,
    hard: Math.floor(n / ROUND),
    step: (n % PLACE_STAGES) + 1,
  }
}

/** 이번 판에 나올 적. 일반 적의 속성은 도전할 때마다 바뀐다. */
export function rollStage(stage: number, rng: Rng): StagePlan {
  const left = [...ELEMENT_IDS]
  const elements = Array.from({ length: 2 + rng.int(2) }, () => left.splice(rng.int(left.length), 1)[0]!)
  const boss = nextMainBoss(stage)
  return {
    stage,
    elements,
    midBoss: { kind: rng.pick(PLACES[placeAt(stage).id].enemies), element: rng.pick(elements) },
    mainBoss: boss.stage === stage ? { id: boss.id, element: boss.element } : null,
  }
}

/** 이번 스테이지부터 처음 만나는 메인 보스. 속성은 스테이지마다 고정이라 미리 보여줄 수 있다. */
export function nextMainBoss(stage: number): { stage: number; id: BossId; element: Element } {
  const at = Math.ceil(stage / MAIN_BOSS.every) * MAIN_BOSS.every
  const { id: place, hard, step } = placeAt(at)
  const { id, element } = PLACES[place].bosses[step / MAIN_BOSS.every - 1]!
  return { stage: at, id, element: hard === 0 ? element : createRng(at).pick(ELEMENT_IDS) }
}

/** 마지막 장소의 마지막 보스가 나오는 스테이지인지. 이기면 집을 다 되찾은 것이다 */
export const isLastBoss = (stage: number) => stage % ROUND === 0

/** 새 장소의 첫 스테이지면 전에 본 적 없는 적들. 첫 장소는 모든 적이 처음이라 따로 알리지 않는다. */
export function newFoes(stage: number): EnemyKind[] {
  const { id, hard, step } = placeAt(stage)
  if (hard > 0 || step > 1 || stage === 1) return []
  const seen = PLACE_IDS.slice(0, PLACE_IDS.indexOf(id)).flatMap((place) => PLACES[place].enemies)
  return PLACES[id].enemies.filter((kind) => !seen.includes(kind))
}

export function stageName(stage: number): string {
  const { id, hard, step } = placeAt(stage)
  const { name } = PLACES[id]
  return hard === 0 ? `${name} ${PLACE_IDS.indexOf(id) + 1}-${step}` : `${name} 어려움 ${hard}-${step}`
}

export const bossShards = (kind: 'mid' | 'main') => BOSS_SHARDS[kind]
