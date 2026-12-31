import { MISSION } from '../data/balance'
import { BASIC_MISSIONS, type BuffKind, type MissionDef } from '../data/missions'
import { trackOf } from './milestones'
import type { GameState, MissionState } from './state'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

export type MissionDay = 'today' | 'yesterday'

/** 새벽 4시에 바뀌는 날짜. tz는 Date.getTimezoneOffset()의 값(분) */
export function dayKey(now: number, tz: number): string {
  return new Date(now - tz * MINUTE - MISSION.dayStartsAt * HOUR).toISOString().slice(0, 10)
}

/** 오늘이 끝나는 시각 */
export function dayEnd(now: number, tz: number): number {
  const shift = tz * MINUTE + MISSION.dayStartsAt * HOUR
  return (Math.floor((now - shift) / DAY) + 1) * DAY + shift
}

const dayBefore = (day: string) => new Date(Date.parse(day) - DAY).toISOString().slice(0, 10)
const keyOf = (day: MissionDay, today: string) => (day === 'today' ? today : dayBefore(today))

export const allMissions = (s: GameState): MissionDef[] => [...BASIC_MISSIONS, ...s.missions.custom]

export function missionsDone(s: GameState, day: MissionDay, today: string): string[] {
  return s.missions.days[keyOf(day, today)] ?? []
}

export function canCheck(s: GameState, id: string, day: MissionDay, today: string): boolean {
  const done = missionsDone(s, day, today)
  return (
    isRemembered(s.missions, keyOf(day, today)) &&
    allMissions(s).some((m) => m.id === id) &&
    done.length < MISSION.perDay &&
    done.filter((d) => d === id).length < MISSION.sameLimit
  )
}

/** 기록이 꽉 찼을 때, 남아 있는 가장 오래된 날보다 앞은 이미 받았는지 알 수 없다. */
function isRemembered({ days }: MissionState, day: string): boolean {
  const kept = Object.keys(days)
  return kept.length < MISSION.keepDays || kept.some((d) => d <= day)
}

/** n번째 칸이 주는 보석. 마지막 칸에는 보너스가 붙는다 */
const gemsFor = (n: number) => MISSION.gems + (n === MISSION.perDay ? MISSION.fullBonus : 0)

export function checkMission(s: GameState, id: string, day: MissionDay, today: string): GameState {
  if (!canCheck(s, id, day, today)) return s
  const done = [...missionsDone(s, day, today), id]
  return { ...s, gems: s.gems + gemsFor(done.length), missions: counted(withDay(s.missions, keyOf(day, today), done), id, 1) }
}

/** 잘못 누른 미션을 되돌린다. 받은 보석을 이미 썼다면 되돌릴 수 없다. */
export function undoMission(s: GameState, id: string, day: MissionDay, today: string): GameState {
  const done = missionsDone(s, day, today)
  const at = done.lastIndexOf(id)
  const refund = gemsFor(done.length)
  if (at < 0 || s.gems < refund) return s
  return { ...s, gems: s.gems - refund, missions: counted(withDay(s.missions, keyOf(day, today), done.toSpliced(at, 1)), id, -1) }
}

function counted(m: MissionState, id: string, by: 1 | -1): MissionState {
  const track = trackOf(id)
  return { ...m, total: { ...m.total, [track]: Math.max(0, m.total[track] + by) } }
}

function withDay(m: MissionState, day: string, done: string[]): MissionState {
  const { [day]: _, ...rest } = m.days
  const days = Object.entries(done.length > 0 ? { ...rest, [day]: done } : rest)
  return { ...m, days: Object.fromEntries(days.sort(([p], [q]) => (p < q ? -1 : 1)).slice(-MISSION.keepDays)) }
}

/** 그날 직접 체크한 미션의 효과. 같은 효과는 한 번만 붙는다. */
export function activeBuffs(s: GameState, today: string): Set<BuffKind> {
  const done = missionsDone(s, 'today', today)
  return new Set(allMissions(s).filter((m) => done.includes(m.id)).map((m) => m.buff))
}

export function addMission(s: GameState, { name, rule, buff }: { name: string; rule: string; buff: BuffKind }): GameState {
  const mission: MissionDef = { id: `custom-${s.nextId}`, name: name.trim(), rule: rule.trim(), buff, custom: true }
  if (!mission.name) return s
  return { ...s, nextId: s.nextId + 1, missions: { ...s.missions, custom: [...s.missions.custom, mission] } }
}

export function removeMission(s: GameState, id: string): GameState {
  return { ...s, missions: { ...s.missions, custom: s.missions.custom.filter((m) => m.id !== id) } }
}
