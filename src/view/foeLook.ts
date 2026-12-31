import { isGuarded } from '../core/battle/foes'
import type { BossId, Enemy, EnemyKind } from '../core/battle/types'
import type { PlaceId } from '../data/places'

/** 적마다 다른 모습. 그림의 크기와 높이는 모두 적 반지름의 배수다 */
interface Look {
  size: number
  /** 체력 막대를 띄울 높이 */
  tall: number
  /** 움직이는 모양. scurry 폴짝폴짝, float 둥둥 */
  gait?: 'scurry' | 'float'
  /** 한 걸음의 빠르기 */
  pace?: number
}

const ENEMY_LOOK: Record<EnemyKind, Look> = {
  blanket: { size: 3.8, tall: 1.35 },
  dust: { size: 3.2, tall: 1.35, gait: 'scurry', pace: 11 },
  ramen: { size: 4.2, tall: 2 },
  bug: { size: 4.7, tall: 1.35, gait: 'float' },
  dishes: { size: 3.9, tall: 2.1 },
  plate: { size: 3.3, tall: 1.5, gait: 'scurry', pace: 12 },
  delivery: { size: 4.2, tall: 1.8, gait: 'scurry', pace: 15 },
  potato: { size: 3.9, tall: 1.9 },
  remote: { size: 5, tall: 2.2, gait: 'float' },
  paper: { size: 4, tall: 1.7, gait: 'scurry', pace: 10 },
  dozy: { size: 4.2, tall: 2.3 },
  shoe: { size: 3.4, tall: 2.2, gait: 'scurry', pace: 9 },
  umbrella: { size: 4.6, tall: 2.4, gait: 'float' },
}
const BOSS_LOOK: Record<BossId, Look> = {
  'five-more-minutes': { size: 3.1, tall: 1.6 },
  'warm-blanket-king': { size: 3.6, tall: 1.9 },
  'do-it-later': { size: 3.7, tall: 1.75 },
  'night-rider': { size: 3.8, tall: 1.9 },
  'one-more-episode': { size: 3.7, tall: 1.75 },
  'cozy-sofa': { size: 3.7, tall: 1.8 },
  'three-days': { size: 3.8, tall: 1.85 },
  'sleepy-tome': { size: 3.9, tall: 2 },
  'rainy-day': { size: 3.7, tall: 1.9, gait: 'float' },
  'lazy-king': { size: 4, tall: 2.1 },
}

export const lookOf = (e: Enemy): Look => (e.boss ? BOSS_LOOK[e.boss] : ENEMY_LOOK[e.kind])

/** 지금 모습의 그림 이름. 쿠션이 있는 적은 막는 동안의 그림이 따로 있다. */
export function foeSprite(e: Enemy): string {
  const variant = e.boss ? bossVariant(e)
    : e.kind === 'potato' && !isGuarded(e) ? '-bare'
    : e.kind === 'umbrella' && e.blocks === 0 ? '-flipped' : ''
  return `${e.boss ?? e.kind}${variant}-${e.element}`
}

function bossVariant(e: Enemy): string {
  switch (e.boss) {
    case 'cozy-sofa': return isGuarded(e) ? '-guard' : ''
    case 'three-days': return e.acts > 0 ? `-${e.acts}` : ''
    case 'lazy-king': return ['', '-guard', '-rush'][e.acts]!
    default: return ''
  }
}

export const roomSprite = (place: PlaceId, tall: boolean) => (tall ? `${place}-tall` : place)

/** 보스가 움직일 때 하는 말. 여럿이면 지금까지 움직인 횟수에 맞는 말을 한다 */
const BOSS_LINES: Partial<Record<BossId, string | string[]>> = {
  'five-more-minutes': '5분만 더...',
  'do-it-later': '이따 할게!',
  'night-rider': '부릉부릉!',
  'one-more-episode': '되감기!',
  'cozy-sofa': '쿠션 방패!',
  'three-days': ['', '하루 했다!', '이틀이면 됐지...', '사흘은 무리야...'],
  'sleepy-tome': '하아암~',
  'rainy-day': '우르릉!',
  'lazy-king': ['', '이불 밖은 위험해', '귀찮게 하지 마!'],
}

export function bossLine(boss: BossId, acts: number): string {
  const line = BOSS_LINES[boss] ?? ''
  return typeof line === 'string' ? line : line[acts]!
}
