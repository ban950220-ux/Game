import { TEAM } from '../data/balance'
import { JOINS } from '../data/companions'
import { newCompanion, type GameState } from './state'
import { COMPANION_IDS, type CompanionId } from './types'

/** 지금까지 만난 동료. 뽑기와 확정 동료에는 이 안에서만 나온다 */
export function metCompanions(bestStage: number): CompanionId[] {
  const later = JOINS.filter((j) => j.after > bestStage).map((j) => j.id)
  return COMPANION_IDS.filter((id) => !later.includes(id))
}

/** 만날 때가 된 동료를 들인다. 바로 데려갈 수 있게 팀에서 가장 낮은 동료와 같은 레벨로 온다. 새로 올 동료가 없으면 그대로 둔다. */
export function joinFriends(s: GameState): GameState {
  const coming = JOINS.filter((j) => j.after <= s.bestStage && !s.companions[j.id]).map((j) => j.id)
  if (coming.length === 0) return s
  const level = Math.min(...(s.team.length > 0 ? s.team.map((id) => s.companions[id]!) : Object.values(s.companions)).map((c) => c.level))
  return {
    ...s,
    companions: { ...s.companions, ...Object.fromEntries(coming.map((id) => [id, { ...newCompanion(), level }])) },
    team: [...s.team, ...coming].slice(0, Math.max(TEAM.size, s.team.length)),
    greet: [...s.greet, ...coming],
  }
}
