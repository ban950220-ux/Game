import type { ItemKind, Grade, Slot } from '../data/items'
import type { MissionDef } from '../data/missions'
import type { Track } from '../data/milestones'
import type { CardStyle } from './battle/types'
import type { CompanionId } from './types'

export const emptyTracks = (): Record<Track, number> => ({ walk: 0, workout: 0, read: 0, clean: 0, custom: 0 })

export type DogStat = 'attack' | 'speed' | 'crit' | 'wall'

export interface CompanionState {
  level: number
  star: number
  /** 성을 올릴 때 쓰는 같은 동료의 수 */
  copies: number
  shards: number
}

export interface Item {
  uid: string
  kind: ItemKind
  grade: Grade
}

export interface MissionState {
  custom: MissionDef[]
  /** 'YYYY-MM-DD' → 그날 채운 미션 id */
  days: Record<string, string[]>
  /** 지금까지 한 횟수. 쉬어도 줄지 않는다 */
  total: Record<Track, number>
  /** 마지막으로 선물을 받은 횟수 */
  gifts: Record<Track, number>
}

export interface Settings {
  speed: 1 | 2
  autoCard: boolean
  cardStyle: CardStyle
  autoContinue: boolean
  autoTeam: boolean
  sound: boolean
  /** 게임을 켜 둔 동안 화면이 꺼지지 않게 한다 */
  keepAwake: boolean
}

/** 저장되는 게임 기록 전부 */
export interface GameState {
  version: 3
  gold: number
  gems: number
  /** 통과한 가장 높은 스테이지. 하나도 못 깼으면 0 */
  bestStage: number
  dog: Record<DogStat, number>
  companions: Partial<Record<CompanionId, CompanionState>>
  team: CompanionId[]
  items: Item[]
  equipped: Record<Slot, string | null>
  /** 칸 강화. 장비가 아니라 칸에 붙어서 바꿔 끼워도 그대로다 */
  plus: Record<Slot, number>
  /** 다음에 만들 아이템이나 나만의 미션의 번호 */
  nextId: number
  pity: { count: number; target: CompanionId }
  missions: MissionState
  /** 환영 택배를 뜯었는지 */
  welcomed: boolean
  /** 집을 다 되찾고 산책을 나갔는지. leaving이면 아직 장면을 보지 않았다 */
  walk: 'not-yet' | 'leaving' | 'done'
  /** 합류했지만 아직 인사하지 않은 동료. 만난 순서대로 */
  greet: CompanionId[]
  settings: Settings
  /** 방치 골드를 어디까지 계산했는지 (밀리초) */
  lastSeen: number
  rng: number
}

export const newCompanion = (): CompanionState => ({ level: 1, star: 1, copies: 0, shards: 0 })

export function newGame(now: number, seed: number): GameState {
  return {
    version: 3,
    gold: 0,
    gems: 0,
    bestStage: 0,
    dog: { attack: 1, speed: 1, crit: 1, wall: 1 },
    companions: { cat: newCompanion(), owl: newCompanion() },
    team: ['owl', 'cat'],
    items: [{ uid: 'i1', kind: 'bone-pistol', grade: 0 }, { uid: 'i2', kind: 'puffy-pad', grade: 0 }],
    equipped: { gun: 'i1', scarf: null, toy: null, pad: 'i2' },
    plus: { gun: 0, scarf: 0, toy: 0, pad: 0 },
    nextId: 3,
    pity: { count: 0, target: 'chick' },
    missions: { custom: [], days: {}, total: emptyTracks(), gifts: emptyTracks() },
    welcomed: false,
    walk: 'not-yet',
    greet: [],
    settings: { speed: 1, autoCard: true, cardStyle: 'balanced', autoContinue: true, autoTeam: true, sound: true, keepAwake: true },
    lastSeen: now,
    rng: seed >>> 0,
  }
}
