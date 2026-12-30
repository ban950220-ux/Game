export type Slot = 'gun' | 'scarf' | 'toy'
export type ItemKind = 'bone-pistol' | 'snack-shotgun' | 'red-scarf' | 'check-scarf' | 'squeaky-ball' | 'old-doll'
/** 일반, 희귀, 영웅, 전설 */
export type Grade = 0 | 1 | 2 | 3

export const SLOTS: Slot[] = ['gun', 'scarf', 'toy']

export const GRADES = ['일반', '희귀', '영웅', '전설'] as const
export const SLOT_NAMES: Record<Slot, string> = { gun: '총', scarf: '스카프', toy: '장난감' }

export interface ItemDef {
  slot: Slot
  name: string
  /** 등급만큼 오르는 능력 */
  stat: 'attack' | 'wall' | 'speed' | 'idle'
  desc: string
}

export const ITEMS: Record<ItemKind, ItemDef> = {
  'bone-pistol': { slot: 'gun', name: '뼈다귀 권총', stat: 'attack', desc: '한 발씩 꾸준히 쏴요' },
  'snack-shotgun': { slot: 'gun', name: '간식 샷건', stat: 'attack', desc: '가까운 적에게 여러 발을 퍼뜨려요' },
  'red-scarf': { slot: 'scarf', name: '빨간 스카프', stat: 'attack', desc: '강아지 공격력이 올라요' },
  'check-scarf': { slot: 'scarf', name: '체크 스카프', stat: 'wall', desc: '방어선 체력이 올라요' },
  'squeaky-ball': { slot: 'toy', name: '삑삑이 공', stat: 'speed', desc: '강아지 공격 속도가 올라요' },
  'old-doll': { slot: 'toy', name: '낡은 인형', stat: 'idle', desc: '방치 골드가 늘어요' },
}
