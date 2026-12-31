import type { Grade, ItemKind } from './items'
import { MILESTONE } from './balance'

/** 횟수를 세는 묶음. 나만의 미션은 몇 가지든 하나로 센다 */
export const TRACKS = ['walk', 'workout', 'read', 'clean', 'custom'] as const
export type Track = (typeof TRACKS)[number]

/** 장비 선물은 이미 가지고 있으면 그것의 등급이 오른다 */
export type Gift = { gems: number } | { items: { kind: ItemKind; grade: Grade }[] }

/** 30번에 영웅으로 받고 100번에 전설이 되는 장비. 산책은 100번에 총도 받는다 */
const GEAR: Record<Exclude<Track, 'custom'>, ItemKind> = {
  walk: 'blossom-wreath', workout: 'soft-dumbbell', read: 'bookmark-ribbon', clean: 'feather-duster',
}

/** after번 다음 선물이 있는 횟수 */
export const stepAfter = (after: number): number => MILESTONE.steps.find((n) => n > after) ?? after + MILESTONE.every

export function giftAt(track: Track, at: number): Gift {
  const step = MILESTONE.steps.indexOf(at)
  if (track === 'custom') return { gems: MILESTONE.customGems[step] ?? MILESTONE.gems }
  if (step === 1) return { items: [{ kind: GEAR[track], grade: 2 }] }
  if (step === 2) {
    const gear = { kind: GEAR[track], grade: 3 as Grade }
    return { items: track === 'walk' ? [gear, { kind: 'golden-bone-gun', grade: 3 }] : [gear] }
  }
  return { gems: MILESTONE.gems }
}
