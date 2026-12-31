import { BUFF, MAIN_BOSS, REROLLS, UNIT } from '../data/balance'
import { unlockedSkills, UNITS } from '../data/companions'
import type { BuffKind } from '../data/missions'
import type { Track } from '../data/milestones'
import type { BattleInput, StagePlan, UnitStats } from './battle/types'
import { buyIdle, idleAmount, stageReward, upgrade, upgradeAll, type IdleSpan, type UpgradeTarget } from './economy'
import { joinFriends, metCompanions } from './friends'
import { equip, equipBest, equipBonus, mergeAll } from './items'
import {
  activeBuffs, addMission, checkMission, dayEnd, dayKey, removeMission, undoMission, type MissionDay,
} from './missions'
import { takeGift } from './milestones'
import { createRng } from './rng'
import { bossShards, isLastBoss } from './stage'
import { exchangeExtra, starUp, starUpAll } from './stars'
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
  | { type: 'buy-idle' }
  | { type: 'star-up' | 'exchange-extra' | 'set-target'; id: CompanionId }
  | { type: 'equip'; uid: string }
  | { type: 'merge-all' | 'equip-best' | 'walk-home' | 'greeted' }
  | { type: 'check-mission' | 'undo-mission'; id: string; day: MissionDay; at: Moment }
  | { type: 'take-gift'; track: Track }
  | { type: 'add-mission'; name: string; rule: string; buff: BuffKind }
  | { type: 'remove-mission'; id: string }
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
      return collectIdle(s, a.at)
    case 'buy-idle':
      return buyIdle(s)
    // 청소 효과는 체크한 때부터 붙는다. 그 전까지의 방치 골드를 먼저 정산한다
    case 'check-mission':
      return checkMission(collectIdle(s, a.at), a.id, a.day, dayKey(a.at.now, a.at.tz))
    case 'undo-mission':
      return undoMission(collectIdle(s, a.at), a.id, a.day, dayKey(a.at.now, a.at.tz))
    case 'take-gift':
      return takeGift(s, a.track)
    case 'add-mission':
      return addMission(s, a)
    case 'remove-mission':
      return removeMission(s, a.id)
    case 'set':
      return { ...s, settings: { ...s.settings, ...a.settings } }
    case 'star-up':
      return starUp(s, a.id)
    case 'exchange-extra':
      return exchangeExtra(s, a.id)
    case 'set-target':
      return !metCompanions(s.bestStage).includes(a.id) ? s : { ...s, pity: { ...s.pity, target: a.id } }
    case 'equip':
      return equip(s, a.uid)
    case 'merge-all':
      return mergeAll(s)
    case 'equip-best':
      return equipBest(s)
    case 'walk-home':
      return s.walk === 'leaving' ? { ...s, walk: 'done' } : s
    case 'greeted':
      return s.greet.length > 0 ? { ...s, greet: s.greet.slice(1) } : s
    case 'battle-end':
      return endBattle(s, a)
  }
}

export interface BattleReward {
  gold: number
  /** 보스를 잡고 받는 조각 */
  shards: { id: CompanionId; amount: number }[]
}

/** 이 판이 끝나면 받을 것. 잡은 보스마다 가진 동료 중 한 명의 조각을 준다. */
export function battleReward(s: GameState, stage: number, wave: number, won: boolean): BattleReward & { rng: number } {
  const rng = createRng(s.rng)
  const bosses = !won ? [] : stage % MAIN_BOSS.every === 0 ? (['mid', 'main'] as const) : (['mid'] as const)
  const shards = bosses.map((boss) => ({ id: rng.pick(ownedCompanions(s)), amount: bossShards(boss) }))
  return { gold: stageReward(stage, wave, won), shards, rng: rng.state }
}

function endBattle(s: GameState, { stage, wave, won }: Extract<Action, { type: 'battle-end' }>): GameState {
  const { gold, shards, rng } = battleReward(s, stage, wave, won)
  const companions = { ...s.companions }
  for (const { id, amount } of shards) companions[id] = { ...companions[id]!, shards: companions[id]!.shards + amount }
  const next = joinFriends({
    ...s, gold: s.gold + gold, companions, rng,
    bestStage: won ? Math.max(s.bestStage, stage) : s.bestStage,
    walk: won && s.walk === 'not-yet' && isLastBoss(stage) ? 'leaving' : s.walk,
  })
  return s.settings.autoContinue ? upgradeAll(equipBest(mergeAll(starUpAll(next)))) : next
}

function collectIdle(s: GameState, at: Moment): GameState {
  return { ...s, gold: s.gold + idleAmount(idleSpan(s, at)), lastSeen: at.now }
}

function idleSpan(s: GameState, { now, tz }: Moment): IdleSpan {
  const from = s.lastSeen
  const boosted = activeBuffs(s, dayKey(from, tz)).has('idleGold')
  return {
    bestStage: s.bestStage, from, to: now,
    bonusUntil: boosted ? dayEnd(from, tz) : 0, bonus: BUFF.idleGold, always: equipBonus(s).idle,
  }
}

/** 지금 받으면 들어올 방치 골드 */
export const pendingIdle = (s: GameState, at: Moment) => Math.floor(idleAmount(idleSpan(s, at)) + 1e-6)

export function buildBattleInput(s: GameState, plan: StagePlan, seed: number, { now, tz }: Moment): BattleInput {
  const buffs = activeBuffs(s, dayKey(now, tz))
  const gear = equipBonus(s)
  const dog: UnitStats = {
    id: 'dog',
    element: null,
    attack: dogStat('attack', s.dog.attack) * (1 + gear.attack) * (buffs.has('dogAttack') ? 1 + BUFF.dogAttack : 1),
    attacksPerSec: dogStat('speed', s.dog.speed) * (1 + gear.speed),
    critChance: Math.min(1, dogStat('crit', s.dog.crit) + gear.crit),
    level: s.dog.attack,
    star: 1,
    skills: unlockedSkills('dog', s.dog.attack),
  }
  const companions = s.team.map((id): UnitStats => {
    const { level, star } = s.companions[id]!
    const { attacksPerSec, critChance } = UNIT[id]
    return {
      id, element: UNITS[id].element, attacksPerSec, critChance, level, star,
      attack: companionAttack(id, level, star) * (1 + gear.friends), skills: unlockedSkills(id, level),
    }
  })
  return {
    seed, plan, units: [dog, ...companions],
    gun: gear.gun,
    pad: gear.pad,
    wallHp: dogStat('wall', s.dog.wall) * (1 + gear.wall) * (buffs.has('wallHp') ? 1 + BUFF.wallHp : 1),
    rerolls: REROLLS + (buffs.has('reroll') ? BUFF.reroll : 0),
  }
}
