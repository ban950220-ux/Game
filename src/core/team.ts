import { TEAM, UNIT } from '../data/balance'
import { UNITS } from '../data/companions'
import { activeLinks } from './battle/links'
import type { StagePlan } from './battle/types'
import { elementMultiplier } from './element'
import type { GameState } from './state'
import { companionAttack } from './stats'
import type { CompanionId, Element } from './types'

/** 이번 판의 적을 상대로 한 평균 피해 배수 */
export function averageMultiplier(e: Element | null, plan: StagePlan): number {
  const enemies = [...plan.elements, plan.midBoss.element, ...(plan.mainBoss ? [plan.mainBoss.element] : [])]
  return enemies.reduce((sum, enemy) => sum + elementMultiplier(e, enemy), 0) / enemies.length
}

export function matchup(e: Element | null, plan: StagePlan): 'good' | 'bad' | 'even' {
  const m = averageMultiplier(e, plan)
  return m > 1 ? 'good' : m < 1 ? 'bad' : 'even'
}

export const ownedCompanions = (s: GameState) => Object.keys(s.companions) as CompanionId[]

/** 가능한 팀을 모두 견줘 가장 강한 팀을 고른다. */
export function bestTeam(s: GameState, plan: StagePlan): CompanionId[] {
  let best: CompanionId[] = []
  let bestScore = -1
  for (const team of teamsOf(ownedCompanions(s), TEAM.size)) {
    const score = teamScore(s, team, plan)
    if (score > bestScore) [best, bestScore] = [team, score]
  }
  // 같은 얼굴이면 서 있던 자리를 그대로 둔다
  return best.length === s.team.length && best.every((id) => s.team.includes(id)) ? s.team : best
}

function teamScore(s: GameState, team: CompanionId[], plan: StagePlan): number {
  const links = activeLinks(team.map((id) => ({ id, level: s.companions[id]!.level }))).length
  const power = team.reduce((sum, id) => {
    const { level, star } = s.companions[id]!
    const perSecond = UNIT[id].attacksPerSec + TEAM.skillsPerSec
    return sum + companionAttack(id, level, star) * perSecond * averageMultiplier(UNITS[id].element, plan)
  }, 0)
  return power * (1 + TEAM.perLink * links)
}

function teamsOf(all: CompanionId[], size: number): CompanionId[][] {
  if (all.length <= size) return [all]
  if (size === 0) return [[]]
  const [first, ...rest] = all as [CompanionId, ...CompanionId[]]
  return [...teamsOf(rest, size - 1).map((t) => [first, ...t]), ...teamsOf(rest, size)]
}

/** 가진 동료만, 겹치지 않게, 정원까지만 남긴다. */
export function setTeam(s: GameState, team: CompanionId[]): GameState {
  const valid = [...new Set(team)].filter((id) => s.companions[id]).slice(0, TEAM.size)
  return { ...s, team: valid }
}
