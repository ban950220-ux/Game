import type { Grade, GunKind, PadKind } from '../../data/items'
import type { CompanionId, Element, UnitId } from '../types'
import type { Rng } from '../rng'

/** plate는 설거지 탑이 갈라지거나 보스가 쏟을 때만 나온다 */
export type EnemyKind =
  | 'blanket' | 'dust' | 'ramen' | 'bug'
  | 'dishes' | 'plate' | 'delivery'
  | 'potato' | 'remote'
  | 'paper' | 'dozy'
  | 'shoe' | 'umbrella'
export type BossId =
  | 'five-more-minutes' | 'warm-blanket-king'
  | 'do-it-later' | 'night-rider'
  | 'one-more-episode' | 'cozy-sofa'
  | 'three-days' | 'sleepy-tome'
  | 'rainy-day' | 'lazy-king'
export type EnemyRole = 'normal' | 'midBoss' | 'mainBoss'

export interface StagePlan {
  stage: number
  elements: Element[]
  midBoss: { kind: EnemyKind; element: Element }
  mainBoss: { id: BossId; element: Element } | null
}

export interface UnitStats {
  id: UnitId
  element: Element | null
  attack: number
  attacksPerSec: number
  critChance: number
  level: number
  star: number
  skills: string[]
}

export interface BattleInput {
  seed: number
  plan: StagePlan
  units: UnitStats[]
  wallHp: number
  rerolls: number
  /** 강아지 총. 샷건은 가까운 적에게 여러 발을 퍼뜨린다 */
  gun?: GunKind
  pad?: PadStats
}

export interface PadStats {
  kind: PadKind
  grade: Grade
}

/** bubble은 비눗방울에 갇힌 것, ember는 끝날 때 터지는 불씨 */
export type StatusKind = 'slow' | 'freeze' | 'stun' | 'sleep' | 'bubble' | 'root' | 'burn' | 'mark' | 'ember'

/** 적에게 걸린 상태. burn은 초당 피해, slow는 줄어드는 속도 비율, mark는 더 받는 피해 비율, ember는 터질 때의 피해를 value에 담는다. */
export interface ActiveStatus {
  kind: StatusKind
  until: number
  value: number
  unit: UnitId
  element: Element | null
  nextTick: number
  /** 다른 불씨에서 옮겨붙은 불씨 */
  spread?: boolean
}

export interface Enemy {
  id: number
  kind: EnemyKind
  role: EnemyRole
  /** 메인 보스일 때만 */
  boss: BossId | null
  /** 횟수가 정해진 움직임을 몇 번 했는지(다시 일어나기, 접시 쏟기, 되감기) */
  acts: number
  element: Element
  x: number
  y: number
  hp: number
  maxHp: number
  /** 자라기 전 최대 체력 */
  baseHp: number
  speed: number
  /** 방어선을 한 번 때릴 때의 피해 */
  damage: number
  radius: number
  age: number
  attackIn: number
  statuses: ActiveStatus[]
  lastHitBy: UnitId | null
  /** 다음에 튕기거나, 펼치거나, 하품하거나, 번개를 칠 수 있는 때 */
  readyAt: number
  /** 종이공이 튕겨 갈 자리, 비 온대의 번개가 떨어질 자리 */
  toX: number | null
  /** 앞으로 튕겨 낼 횟수 */
  blocks: number
  /** 신발 짝의 번호. 한 짝이 쓰러지면 남은 짝이 화를 낸다 */
  pair: number | null
  angry: boolean
  /** 작심삼일이 날을 세기 시작한 때, 만사귀찮 대왕이 방법을 바꾼 때의 age */
  since: number
}

export interface UnitState extends UnitStats {
  x: number
  y: number
  cooldown: number
  /** 하품이 옮아 from부터 until까지 잔다. 그 전까지는 by번 적의 예고다 */
  nap: { from: number; until: number; by: number } | null
}

export interface Shot {
  id: number
  owner: UnitId
  element: Element | null
  x: number
  y: number
  vx: number
  vy: number
  damage: number
  crit: boolean
  /** 앞으로 더 뚫을 수 있는 적의 수 */
  pierce: number
  /** 더 날아갈 수 있는 거리 */
  range: number
  /** 맞은 자리에서 함께 다치는 거리. 터지지 않으면 0 */
  blast: number
  /** 황금 뼈다귀 총의 커다란 뼈다귀 */
  big: boolean
  hitIds: number[]
}

export interface Zone {
  id: number
  skill: string
  unit: UnitId
  x: number
  y: number
  radius: number
  dps: number
  /** 안에 있는 적이 느려지는 비율 */
  slow: number
  until: number
  nextTick: number
}

export interface SkillState {
  id: string
  owner: UnitId
  rank: number
  cooldown: number
  /** 마지막으로 쓸 때 비운 도토리나 받은 피해. 따라 하면 이만큼으로 친다 */
  spent?: number
}

/** 연타 스킬의 남은 타격 */
export interface PendingStrike {
  at: number
  skill: string
  left: number
  /** 따라 한 스킬이면 약해진 만큼 */
  power: number
}

/** 앵무새가 곧 따라 할 스킬 */
export interface Echo {
  at: number
  skill: string
  power: number
}

/** 잠시 팀에 붙는 효과 */
export interface Boost {
  stat: 'crit' | 'speed'
  value: number
  until: number
}

/** 밟으면 터지는 도토리 */
export interface Trap {
  id: number
  unit: UnitId
  x: number
  y: number
  radius: number
  damage: number
}

export interface CardOffer {
  kind: 'new' | 'upgrade' | 'link' | 'filler'
  id: string
  name: string
  desc: string
  owner: UnitId | null
  tag: 'attack' | 'defense'
  /** 링크 카드의 두 동료 */
  pair?: [CompanionId, CompanionId]
  /** 고르면 되는 단계 */
  rank: number
  /** 속성 탄환의 속성 */
  element?: Element
  /** 속성 탄환을 고르면 이번 적에게 지금보다 유리해지는지 */
  matchup?: 'good' | 'bad' | 'even'
}

export type CardStyle = 'attack' | 'defense' | 'balanced'

export interface QueuedSpawn {
  at: number
  kind: EnemyKind
  element: Element
  role: EnemyRole
  boss?: BossId
  x: number
  pair?: number
}

export type BattleStatus = 'running' | 'choosing' | 'won' | 'lost'

export interface Battle {
  status: BattleStatus
  plan: StagePlan
  rng: Rng
  nextId: number
  time: number
  wave: number
  nextWaveAt: number
  queue: QueuedSpawn[]
  wallHp: number
  wallMaxHp: number
  units: UnitState[]
  enemies: Enemy[]
  shots: Shot[]
  zones: Zone[]
  strikes: PendingStrike[]
  gun: GunKind
  pad: PadStats | null
  /** 강아지가 지금까지 쏜 횟수 */
  volleys: number
  /** 길고양이의 '아홉 목숨'을 썼는지, 언제까지 방어선이 깎이지 않는지 */
  usedLife: boolean
  safeUntil: number
  /** 방어선 체력보다 먼저 깎이는 보호막 */
  shield: number
  level: number
  xp: number
  skills: SkillState[]
  offers: CardOffer[]
  /** 이번 판에 받은 다시 뽑기 수 */
  rerolls: number
  rerollsLeft: number
  /** 이번 판에 쓰러뜨린 적의 수 */
  kills: number
  /** 이번 판에만 붙는 공격력, 공격 속도 배수 */
  buffs: { attack: number; speed: number }
  boosts: Boost[]
  /** 몇 초에 걸쳐 채울 방어선. left는 남은 양 */
  baths: { left: number; perSec: number }[]
  /** 다람쥐가 모아 둔 도토리와 숨겨 둔 도토리 */
  acorns: number
  traps: Trap[]
  /** 고슴도치가 웅크린 동안과, 때린 적이 되맞는 위력 */
  thorns: { until: number; power: number }
  /** 가시 폭발을 쓴 뒤로 방어선이 받은 피해 */
  taken: number
  echoes: Echo[]
  /** 마지막에 나간 동료의 카드 스킬 */
  lastCast: string | null
}

export type BattleEvent =
  | { type: 'wave'; wave: number }
  | { type: 'spawn'; enemyId: number; kind: EnemyKind; role: EnemyRole; boss: BossId | null; element: Element; wave: number }
  | { type: 'shoot'; unit: UnitId }
  | { type: 'hit'; enemyId: number; unit: UnitId; damage: number; crit: boolean; multiplier: number; guarded: boolean; blocked: boolean; x: number; y: number }
  | { type: 'kill'; enemyId: number; kind: EnemyKind; role: EnemyRole; x: number; y: number }
  | { type: 'revive'; enemyId: number; x: number; y: number }
  /** 접시 쏟기, 돌진 예고, 되감기, 쿠션 세우기, 날이 바뀜, 하품 예고, 번개 예고, 방법을 바꿈 */
  | { type: 'boss-act'; enemyId: number; boss: BossId; x: number; y: number }
  /** 졸린 책이 펼쳐짐, 신발이 화를 냄 */
  | { type: 'foe-act'; enemyId: number; kind: EnemyKind; x: number; y: number; radius: number }
  | { type: 'blast'; x: number; y: number; radius: number }
  /** 불씨가 터짐, 덫을 밟음 */
  | { type: 'pop'; what: 'ember' | 'trap'; x: number; y: number; radius: number }
  | { type: 'wall-hit'; enemyId: number; damage: number; x: number; y: number }
  | { type: 'skill'; skill: string; unit: UnitId; x: number; y: number; radius: number; targets: { x: number; y: number }[]; echo?: boolean }
  /** 특수 스킬이 작동했다 */
  | { type: 'special'; unit: CompanionId; x: number; y: number; radius: number }
  | { type: 'pad-heal' }
  | { type: 'level-up'; level: number }
  | { type: 'won' }
  | { type: 'lost' }
