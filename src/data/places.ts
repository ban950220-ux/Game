import type { BossId, EnemyKind } from '../core/battle/types'
import type { Element } from '../core/types'
import type { WAVE } from './balance'

export type PlaceId = 'bedroom' | 'kitchen' | 'living' | 'study' | 'entry'

export interface PlaceDef {
  name: string
  enemies: EnemyKind[]
  /** 메인 보스가 없는 마지막 웨이브에 떼로 몰려오는 적 */
  horde: keyof typeof WAVE.hordeShare
  /** 5번째와 10번째 스테이지의 보스. 어려움에서는 속성이 바뀐다 */
  bosses: { id: BossId; element: Element }[]
}

/** 지나가는 순서대로 */
export const PLACES: Record<PlaceId, PlaceDef> = {
  bedroom: {
    name: '침실', enemies: ['blanket', 'dust', 'ramen', 'bug'], horde: 'dust',
    bosses: [{ id: 'five-more-minutes', element: 'water' }, { id: 'warm-blanket-king', element: 'fire' }],
  },
  kitchen: {
    name: '주방', enemies: ['dishes', 'delivery', 'ramen', 'dust'], horde: 'dust',
    bosses: [{ id: 'do-it-later', element: 'earth' }, { id: 'night-rider', element: 'fire' }],
  },
  living: {
    name: '거실', enemies: ['potato', 'remote', 'bug', 'blanket'], horde: 'bug',
    bosses: [{ id: 'one-more-episode', element: 'electric' }, { id: 'cozy-sofa', element: 'wood' }],
  },
  study: {
    name: '서재', enemies: ['paper', 'dozy', 'bug', 'dust'], horde: 'dust',
    bosses: [{ id: 'three-days', element: 'wood' }, { id: 'sleepy-tome', element: 'water' }],
  },
  entry: {
    name: '현관', enemies: ['shoe', 'umbrella', 'delivery', 'potato'], horde: 'delivery',
    bosses: [{ id: 'rainy-day', element: 'electric' }, { id: 'lazy-king', element: 'earth' }],
  },
}

export const PLACE_IDS = Object.keys(PLACES) as PlaceId[]
