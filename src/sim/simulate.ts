import { createBattle, step } from '../core/battle/battle'
import { autoPick, pickCard } from '../core/battle/cards'
import { buildBattleInput, reduce, type Moment } from '../core/game'
import { openWelcome, pullGacha } from '../core/gacha'
import { createRng, type Rng } from '../core/rng'
import { rollStage } from '../core/stage'
import { newGame, type GameState } from '../core/state'
import { bestTeam } from '../core/team'
import { AUTO_PICK_AFTER, GACHA, IDLE, PREP_SECONDS, RESULT_SECONDS } from '../data/balance'

const HOUR = 3_600_000
/** 하루에 두 번, 아침 8시와 저녁 8시에 켠다 */
const SESSIONS = [8, 20]
const MISSIONS = ['walk', 'workout', 'read', 'clean'] as const
const SPEED = 2

export interface SimOptions {
  days: number
  missionsPerDay: 0 | 4
  minutesPerDay: number
  seed: number
  /** 보석을 어디에 쓰는지. gacha는 10번 뜯기, idle은 방치 골드 바로 받기 */
  spend?: 'gacha' | 'idle'
}

export interface SimDay {
  day: number
  bestStage: number
  /** 강아지 공격력 레벨 */
  level: number
  /** 이날까지 한 스테이지에 가장 오래 머문 시간 */
  longestStuckHours: number
}

export interface SimResult {
  days: SimDay[]
  /** 이긴 판의 길이(분). 1배속 기준 */
  wonMinutes: number[]
  battles: number
  state: GameState
}

/** 연속 도전, 자동 편성, 자동 선택을 켜 두고 매일 켜는 사람을 흉내 낸다. */
export function simulateDays({ days, missionsPerDay, minutesPerDay, seed, spend = 'gacha' }: SimOptions): SimResult {
  const rng = createRng(seed)
  let clock = SESSIONS[0]! * HOUR
  const at = (): Moment => ({ now: clock, tz: 0 })
  let s = openWelcome(newGame(clock, rng.int(2 ** 31))).state
  let clearedAt = clock
  let longest = 0
  const result: SimResult = { days: [], wonMinutes: [], battles: 0, state: s }

  for (let day = 1; day <= days; day++) {
    SESSIONS.forEach((hour, i) => {
      clock = ((day - 1) * 24 + hour) * HOUR
      s = reduce(s, { type: 'collect-idle', at: at() })
      // 네 가지를 다 하는 날은 아침과 저녁에 두 개씩 체크한다
      const share = missionsPerDay / SESSIONS.length
      for (const id of MISSIONS.slice(i * share, (i + 1) * share)) {
        s = reduce(s, { type: 'check-mission', id, day: 'today', at: at() })
        s = reduce(s, { type: 'take-gift', track: id })
      }
      s = spendGems(s, spend)
      s = growAll(s)
      const end = clock + (minutesPerDay / SESSIONS.length) * 60_000
      while (clock < end) {
        const stage = s.bestStage + 1
        const { won, wave, seconds, picks } = playBattle(s, at(), rng)
        clock += (seconds / SPEED + picks * AUTO_PICK_AFTER + PREP_SECONDS + RESULT_SECONDS) * 1000
        s = reduce(reduce(s, { type: 'collect-idle', at: at() }), { type: 'battle-end', stage, wave, won })
        result.battles++
        if (!won) continue
        result.wonMinutes.push(seconds / 60)
        longest = Math.max(longest, (clock - clearedAt) / HOUR)
        clearedAt = clock
      }
    })
    result.days.push({ day, bestStage: s.bestStage, level: s.dog.attack, longestStuckHours: Math.max(longest, (clock - clearedAt) / HOUR) })
  }
  return { ...result, state: s }
}

function playBattle(s: GameState, at: Moment, rng: Rng) {
  const plan = rollStage(s.bestStage + 1, rng)
  const team = reduce(s, { type: 'set-team', team: bestTeam(s, plan) })
  const b = createBattle(buildBattleInput(team, plan, rng.int(2 ** 31), at))
  let picks = 0
  while (b.status === 'running' || b.status === 'choosing') {
    if (b.status === 'running') step(b)
    else {
      pickCard(b, autoPick(b.offers, s.settings.cardStyle))
      picks++
    }
  }
  return { won: b.status === 'won', wave: b.wave, seconds: b.time, picks }
}

function spendGems(s: GameState, spend: 'gacha' | 'idle'): GameState {
  while (spend === 'gacha' && s.gems >= GACHA.price * 10) s = pullGacha(s, 10).state
  while (spend === 'idle' && s.gems >= IDLE.buyGems) s = reduce(s, { type: 'buy-idle' })
  return s
}

/** 메뉴의 자동 버튼을 모두 누른다. */
function growAll(s: GameState): GameState {
  for (const id of Object.keys(s.companions) as (keyof GameState['companions'])[]) {
    s = reduce(s, { type: 'star-up', id })
    s = reduce(s, { type: 'exchange-extra', id })
  }
  for (const type of ['merge-all', 'equip-best', 'upgrade-all'] as const) s = reduce(s, { type })
  return s
}
