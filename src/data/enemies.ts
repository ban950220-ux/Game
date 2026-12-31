import type { BossId, EnemyKind } from '../core/battle/types'
import { BLOCK_WORTH, ENEMY, GUARD } from './balance'

export interface EnemyDef {
  name: string
  desc: string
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
  /** 쓰러질 때 남기는 접시의 수 */
  split?: number
  /** 남은 체력이 이 비율보다 많은 동안은 피해를 덜 받는다 */
  guardUntil?: number
  /** 곁에 있는 적을 빠르게 한다 */
  haste?: { radius: number; value: number }
  /** 맞으면 옆으로 튕긴다 */
  hop?: { distance: number; rest: number; speed: number }
  /** 때마다 곁의 다른 적의 체력을 채워 준다 */
  mend?: { every: number; radius: number; value: number }
  /** 짝이 쓰러지면 이만큼 빨라진다. 이 값이 있는 적은 둘씩 짝이 된다 */
  anger?: number
  /** 처음 몇 번은 피해를 받지 않는다 */
  blocks?: number
  midBlocks?: number
}

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  blanket: { name: '이불 유령', desc: '느리지만 튼튼해요', ...ENEMY.blanket },
  dust: { name: '먼지 뭉치', desc: '작고 여럿이 몰려와요', ...ENEMY.dust },
  ramen: { name: '야식 괴물', desc: '그냥 두면 점점 커져요', ...ENEMY.ramen },
  bug: { name: '알림 벌레', desc: '멀리서 알림을 던져요', ...ENEMY.bug },
  dishes: { name: '설거지 탑', desc: '쓰러지면 접시 두 장으로 갈라져요', ...ENEMY.dishes },
  plate: { name: '접시', desc: '작고 빨라요', ...ENEMY.plate },
  delivery: { name: '배달 봉투', desc: '약하지만 아주 빨라요', ...ENEMY.delivery },
  potato: { name: '소파 감자', desc: '쿠션이 있는 동안 절반만 아파해요', ...ENEMY.potato },
  remote: { name: '리모컨 유령', desc: '곁에 있는 적을 빠르게 해요', ...ENEMY.remote },
  paper: { name: '구겨진 종이공', desc: '맞으면 옆으로 튕겨요', ...ENEMY.paper },
  dozy: { name: '졸린 책', desc: '곁에 있는 적의 기운을 채워 줘요', ...ENEMY.dozy },
  shoe: { name: '짝 잃은 신발', desc: '한 짝만 남으면 화가 나서 빨라져요', ...ENEMY.shoe },
  umbrella: { name: '고집 센 우산', desc: '처음 몇 번은 튕겨 내요', ...ENEMY.umbrella },
}

export const BOSSES: Record<BossId, { name: string; desc: string }> = {
  'five-more-minutes': { name: '5분만 더', desc: '쓰러뜨려도 한 번 다시 일어나요' },
  'warm-blanket-king': { name: '뜨끈한 이불 대왕', desc: '먼지 뭉치를 계속 불러요' },
  'do-it-later': { name: '이따 할게', desc: '아플 때마다 접시를 쏟아요' },
  'night-rider': { name: '심야 배달 대왕', desc: '부릉거린 뒤 확 달려들어요' },
  'one-more-episode': { name: '한 편만 더', desc: '되감기로 체력을 세 번까지 되찾아요' },
  'cozy-sofa': { name: '푹신한 소파 대왕', desc: '쿠션을 세우면 절반만 아파해요' },
  'three-days': { name: '작심삼일', desc: '처음엔 단단하지만 사흘이 지나면 꺾여요' },
  'sleepy-tome': { name: '잠 오는 백과사전', desc: '하품으로 우리 동료를 재워요' },
  'rainy-day': { name: '비 온대', desc: '떠 있어서 밀리지 않고, 멀리서 번개를 쳐요' },
  'lazy-king': { name: '만사귀찮 대왕', desc: '아플 때마다 다른 수를 써요' },
}

/** 쿠션 때문에 체력보다 몇 배 더 때려야 하는지 */
export function guardRate(kind: EnemyKind): number {
  const until = ENEMIES[kind].guardUntil
  return until === undefined ? 1 : until + (1 - until) / GUARD
}

/** 쿠션, 갈라지는 접시, 튕겨 내기까지 다 잡는 데 드는 체력 배수. 한 웨이브의 양을 맞출 때 쓴다 */
export function toughness(kind: EnemyKind): number {
  const { hp, split = 0, blocks = 0 } = ENEMIES[kind]
  return hp * guardRate(kind) + split * ENEMIES.plate.hp + blocks * BLOCK_WORTH
}
