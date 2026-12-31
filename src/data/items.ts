export type Slot = 'gun' | 'scarf' | 'toy' | 'pad'
export type ItemKind =
  | 'bone-pistol' | 'snack-shotgun' | 'squeaky-machinegun' | 'tennis-bazooka' | 'golden-bone-gun'
  | 'red-scarf' | 'check-scarf' | 'bell-collar' | 'blossom-wreath' | 'bookmark-ribbon'
  | 'squeaky-ball' | 'old-doll' | 'tug-rope' | 'soft-dumbbell' | 'feather-duster'
  | 'puffy-pad' | 'cool-mat' | 'pressure-mat'
/** 강아지가 쏘는 방식 */
export type GunKind = 'single' | 'spread' | 'rapid' | 'blast' | 'golden'
/** 방석의 성격. 웨이브마다 채우기, 적이 뜸하게 때리기, 때린 적에게 되돌려주기 */
export type PadKind = 'puffy' | 'cool' | 'pressure'
/** 일반, 희귀, 영웅, 전설 */
export type Grade = 0 | 1 | 2 | 3

export const SLOTS: Slot[] = ['gun', 'scarf', 'toy', 'pad']

export const GRADES = ['일반', '희귀', '영웅', '전설'] as const
export const SLOT_NAMES: Record<Slot, string> = { gun: '총', scarf: '스카프', toy: '장난감', pad: '방석' }

export interface ItemDef {
  slot: Slot
  name: string
  /** 등급만큼 오르는 능력. friends는 동료 공격력 */
  stat: 'attack' | 'wall' | 'speed' | 'idle' | 'crit' | 'friends'
  desc: string
  gun?: GunKind
  pad?: PadKind
  /** 미션을 꾸준히 하면 받는 것. 뽑기로 나오지 않고 합치기 재료로도 쓰지 않는다 */
  gift?: true
}

export const ITEMS: Record<ItemKind, ItemDef> = {
  'bone-pistol': { slot: 'gun', name: '뼈다귀 권총', stat: 'attack', gun: 'single', desc: '한 발씩 꾸준히 쏴요' },
  'snack-shotgun': { slot: 'gun', name: '간식 샷건', stat: 'attack', gun: 'spread', desc: '가까운 적에게 여러 발을 퍼뜨려요' },
  'squeaky-machinegun': { slot: 'gun', name: '삑삑이 기관총', stat: 'attack', gun: 'rapid', desc: '한 발은 약하지만 아주 빠르게 쏴요' },
  'tennis-bazooka': { slot: 'gun', name: '테니스공 바주카', stat: 'attack', gun: 'blast', desc: '느리지만 맞은 자리가 크게 터져요' },
  'golden-bone-gun': { slot: 'gun', name: '황금 뼈다귀 총', stat: 'attack', gun: 'golden', gift: true, desc: '열 번째마다 커다란 뼈다귀가 한 줄을 꿰뚫어요' },
  'red-scarf': { slot: 'scarf', name: '빨간 스카프', stat: 'attack', desc: '강아지 공격력이 올라요' },
  'check-scarf': { slot: 'scarf', name: '체크 스카프', stat: 'wall', desc: '방어선 체력이 올라요' },
  'bell-collar': { slot: 'scarf', name: '방울 목걸이', stat: 'crit', desc: '강아지 치명타 확률이 올라요' },
  'blossom-wreath': { slot: 'scarf', name: '벚꽃 화환', stat: 'wall', gift: true, desc: '방어선 체력이 올라요' },
  'bookmark-ribbon': { slot: 'scarf', name: '책갈피 리본', stat: 'friends', gift: true, desc: '동료 공격력이 올라요' },
  'squeaky-ball': { slot: 'toy', name: '삑삑이 공', stat: 'speed', desc: '강아지 공격 속도가 올라요' },
  'old-doll': { slot: 'toy', name: '낡은 인형', stat: 'idle', desc: '방치 골드가 늘어요' },
  'tug-rope': { slot: 'toy', name: '터그 로프', stat: 'friends', desc: '동료 공격력이 올라요' },
  'soft-dumbbell': { slot: 'toy', name: '말랑 아령', stat: 'attack', gift: true, desc: '강아지 공격력이 올라요' },
  'feather-duster': { slot: 'toy', name: '먼지떨이', stat: 'idle', gift: true, desc: '방치 골드가 늘어요' },
  'puffy-pad': { slot: 'pad', name: '푹신 방석', stat: 'wall', pad: 'puffy', desc: '웨이브를 넘길 때마다 방어선을 채우고, 가득 차면 보호막을 둘러요' },
  'cool-mat': { slot: 'pad', name: '쿨매트', stat: 'wall', pad: 'cool', desc: '시원해서 적이 방어선을 뜸하게 때려요' },
  'pressure-mat': { slot: 'pad', name: '지압 매트', stat: 'wall', pad: 'pressure', desc: '방어선을 때린 적이 따끔하게 되돌려받아요' },
}

/** 뽑기에서 나오는 장비 */
export const PULLED_ITEMS = (Object.keys(ITEMS) as ItemKind[]).filter((k) => !ITEMS[k].gift)
