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

/**
 * 가능한 팀을 모두 견줘 가장 강한 팀을 고른다. 15명이면 1365팀이라, 동료의 힘과 이어진 짝은 미리 한 번만 센다.
 */
export function bestTeam(s: GameState, plan: StagePlan): CompanionId[] {
  const all = ownedCompanions(s)
  const power = all.map((id) => {
    const { level, star } = s.companions[id]!
    return companionAttack(id, level, star) * (UNIT[id].attacksPerSec + TEAM.skillsPerSec) * averageMultiplier(UNITS[id].element, plan)
  })
  const links = activeLinks(all.map((id) => ({ id, level: s.companions[id]!.level })))
  const linked = all.map((a) => all.map((b) => links.some(({ pair }) => pair.includes(a) && pair.includes(b) && a !== b)))
  const size = Math.min(TEAM.size, all.length)
  let best: number[] = []
  let bestScore = -1
  const look = (team: number[], from: number, total: number, pairs: number) => {
    if (team.length === size) {
      const score = total * (1 + TEAM.perLink * pairs)
      if (score > bestScore) [best, bestScore] = [team, score]
      return
    }
    for (let i = from; i <= all.length - (size - team.length); i++) {
      look([...team, i], i + 1, total + power[i]!, pairs + team.filter((j) => linked[i]![j]).length)
    }
  }
  look([], 0, 0, 0)
  const ids = best.map((i) => all[i]!)
  // 같은 얼굴이면 서 있던 자리를 그대로 둔다
  return ids.length === s.team.length && ids.every((id) => s.team.includes(id)) ? s.team : ids
}

/** 가진 동료만, 겹치지 않게, 정원까지만 남긴다. */
export function setTeam(s: GameState, team: CompanionId[]): GameState {
  const valid = [...new Set(team)].filter((id) => s.companions[id]).slice(0, TEAM.size)
  return { ...s, team: valid }
}
