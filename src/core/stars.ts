import { STAR } from '../data/balance'
import { goldForHours } from './economy'
import type { CompanionState, GameState } from './state'
import type { CompanionId } from './types'

/** 지금 성에서 다음 성으로 올릴 때 필요한 같은 동료의 수 */
export const copiesNeeded = (star: number) => star

/** 조각까지 합쳐 쓸 수 있는 같은 동료의 수 */
export const copiesReady = (c: CompanionState) => c.copies + Math.floor(c.shards / STAR.shardsPerCopy)

export function canStarUp(s: GameState, id: CompanionId): boolean {
  const c = s.companions[id]
  return !!c && c.star < STAR.max && copiesReady(c) >= copiesNeeded(c.star)
}

export function starUp(s: GameState, id: CompanionId): GameState {
  if (!canStarUp(s, id)) return s
  const c = s.companions[id]!
  return withCompanion(s, id, { ...spend(c, copiesNeeded(c.star)), star: c.star + 1 })
}

/** 5성에서 남는 같은 동료를 골드로 바꾼다. */
export function exchangeExtra(s: GameState, id: CompanionId): GameState {
  const c = s.companions[id]
  if (!c || c.star < STAR.max || copiesReady(c) === 0) return s
  const count = copiesReady(c)
  return { ...withCompanion(s, id, spend(c, count)), gold: s.gold + goldForHours(s, STAR.extraHours) * count }
}

/** 올릴 수 있는 성을 모두 올리고 남는 것은 바꾼다. */
export function starUpAll(s: GameState): GameState {
  for (const id of Object.keys(s.companions) as CompanionId[]) {
    while (canStarUp(s, id)) s = starUp(s, id)
    s = exchangeExtra(s, id)
  }
  return s
}

/** 같은 동료를 먼저 쓰고 모자란 만큼 조각을 쓴다. */
function spend(c: CompanionState, count: number): CompanionState {
  const fromCopies = Math.min(c.copies, count)
  return { ...c, copies: c.copies - fromCopies, shards: c.shards - (count - fromCopies) * STAR.shardsPerCopy }
}

const withCompanion = (s: GameState, id: CompanionId, c: CompanionState): GameState =>
  ({ ...s, companions: { ...s.companions, [id]: c } })
