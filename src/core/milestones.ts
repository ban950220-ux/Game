import { BASIC_MISSIONS } from '../data/missions'
import { giftAt, stepAfter, TRACKS, type Gift, type Track } from '../data/milestones'
import { addItem } from './items'
import { emptyTracks, type GameState } from './state'

export const trackOf = (missionId: string): Track =>
  BASIC_MISSIONS.some((m) => m.id === missionId) ? (missionId as Track) : 'custom'

/** 날마다 남긴 기록에서 센 횟수. 횟수를 따로 세기 전의 기록을 열 때 쓴다 */
export function countDays(days: Record<string, string[]>): Record<Track, number> {
  const total = emptyTracks()
  for (const id of Object.values(days).flat()) total[trackOf(id)]++
  return total
}

export interface NextGift {
  /** 이 선물을 받는 횟수 */
  at: number
  /** 더 해야 하는 횟수. 0이면 지금 받을 수 있다 */
  left: number
  gift: Gift
}

export function nextGift(s: GameState, track: Track): NextGift {
  const at = stepAfter(s.missions.gifts[track])
  return { at, left: Math.max(0, at - s.missions.total[track]), gift: giftAt(track, at) }
}

export const anyGift = (s: GameState) => TRACKS.some((t) => nextGift(s, t).left === 0)

/** 횟수를 채운 선물을 하나 받는다. 체크를 되돌려도 받은 선물은 남고, 다시 채워도 또 주지 않는다. */
export function takeGift(s: GameState, track: Track): GameState {
  const { at, left, gift } = nextGift(s, track)
  if (left > 0) return s
  s = { ...s, missions: { ...s.missions, gifts: { ...s.missions.gifts, [track]: at } } }
  if ('gems' in gift) return { ...s, gems: s.gems + gift.gems }
  for (const { kind, grade } of gift.items) {
    s = s.items.some((i) => i.kind === kind)
      ? { ...s, items: s.items.map((i) => (i.kind === kind ? { ...i, grade } : i)) }
      : addItem(s, kind, grade).state
  }
  return s
}
