import { MAIN_BOSS, REROLLS, UNIT } from '../data/balance'
import { unlockedSkills, UNITS } from '../data/companions'
import type { BattleInput, StagePlan, UnitStats } from './battle/types'
import { idleAmount, stageReward, upgrade, upgradeAll, type IdleSpan, type UpgradeTarget } from './economy'
import { createRng } from './rng'
import { bossShards } from './stage'
import type { GameState, Settings } from './state'
import { companionAttack, dogStat } from './stats'
import { ownedCompanions, setTeam } from './team'
import type { CompanionId } from './types'

/** 지금 시각(밀리초)과 시간대(분, Date.getTimezoneOffset과 같은 방향) */
export interface Moment {
  now: number
  tz: number
}

export type Action =
  | { type: 'upgrade'; target: UpgradeTarget }
  | { type: 'upgrade-all' }
  | { type: 'battle-end'; stage: number; wave: number; won: boolean }
  | { type: 'set-team'; team: CompanionId[] }
  | { type: 'collect-idle'; at: Moment }
  | { type: 'set'; settings: Partial<Settings> }

/** 게임 기록을 바꾸는 유일한 곳. */
export function reduce(s: GameState, a: Action): GameState {
  switch (a.type) {
    case 'upgrade':
      return upgrade(s, a.target)
    case 'upgrade-all':
      return upgradeAll(s)
    case 'set-team':
      return setTeam(s, a.team)
    case 'collect-idle':
      return { ...s, gold: s.gold + idleAmount(idleSpan(s, a.at)), lastSeen: a.at.now }
    case 'set':
      return { ...s, settings: { ...s.settings, ...a.settings } }
    case 'battle-end':
      return endBattle(s, a)
  }
}

function endBattle(s: GameState, { stage, wave, won }: Extract<Action, { type: 'battle-end' }>): GameState {
  const next = {
    ...(won ? giveBossShards(s, stage) : s),
    gold: s.gold + stageReward(stage, wave, won),
    bestStage: won ? Math.max(s.bestStage, stage) : s.bestStage,
  }
  return s.settings.autoContinue ? upgradeAll(next) : next
}

/** 잡은 보스마다 가진 동료 중 한 명의 조각을 준다. */
function giveBossShards(s: GameState, stage: number): GameState {
  const rng = createRng(s.rng)
  const companions = { ...s.companions }
  for (const boss of stage % MAIN_BOSS.every === 0 ? (['mid', 'main'] as const) : (['mid'] as const)) {
    const id = rng.pick(ownedCompanions(s))
    companions[id] = { ...companions[id]!, shards: companions[id]!.shards + bossShards(boss) }
  }
  return { ...s, companions, rng: rng.state }
}

function idleSpan(s: GameState, at: Moment): IdleSpan {
  return { bestStage: s.bestStage, from: s.lastSeen, to: at.now, bonusUntil: 0, bonus: 0 }
}

/** 지금 받으면 들어올 방치 골드 */
export const pendingIdle = (s: GameState, at: Moment) => Math.floor(idleAmount(idleSpan(s, at)) + 1e-6)

export function buildBattleInput(s: GameState, plan: StagePlan, seed: number, _at: Moment): BattleInput {
  const dog: UnitStats = {
    id: 'dog',
    element: null,
    attack: dogStat('attack', s.dog.attack),
    attacksPerSec: dogStat('speed', s.dog.speed),
    critChance: dogStat('crit', s.dog.crit),
    level: s.dog.attack,
    star: 1,
    skills: unlockedSkills('dog', s.dog.attack),
  }
  const companions = s.team.map((id): UnitStats => {
    const { level, star } = s.companions[id]!
    const { attacksPerSec, critChance } = UNIT[id]
    return {
      id, element: UNITS[id].element, attacksPerSec, critChance, level, star,
      attack: companionAttack(id, level, star), skills: unlockedSkills(id, level),
    }
  })
  return { seed, plan, units: [dog, ...companions], wallHp: dogStat('wall', s.dog.wall), rerolls: REROLLS }
}
