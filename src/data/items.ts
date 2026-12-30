export type Slot = 'gun' | 'scarf' | 'toy'
export type ItemKind = 'bone-pistol' | 'snack-shotgun' | 'red-scarf' | 'check-scarf' | 'squeaky-ball' | 'old-doll'
/** 일반, 희귀, 영웅, 전설 */
export type Grade = 0 | 1 | 2 | 3

export const SLOTS: Slot[] = ['gun', 'scarf', 'toy']

export const ITEMS: Record<ItemKind, { slot: Slot; name: string }> = {
  'bone-pistol': { slot: 'gun', name: '뼈다귀 권총' },
  'snack-shotgun': { slot: 'gun', name: '간식 샷건' },
  'red-scarf': { slot: 'scarf', name: '빨간 스카프' },
  'check-scarf': { slot: 'scarf', name: '체크 스카프' },
  'squeaky-ball': { slot: 'toy', name: '삑삑이 공' },
  'old-doll': { slot: 'toy', name: '낡은 인형' },
}
