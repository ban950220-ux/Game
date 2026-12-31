import { applyStats, createBattle, step } from '../core/battle/battle'
import { autoPick, pickCard, rerollCards } from '../core/battle/cards'
import type { Battle, BattleEvent, StagePlan } from '../core/battle/types'
import { battleReward, buildBattleInput, type BattleReward, type Moment } from '../core/game'
import { dayKey } from '../core/missions'
import { createRng } from '../core/rng'
import { rollStage } from '../core/stage'
import type { GameState } from '../core/state'
import { bestTeam } from '../core/team'
import type { CompanionId } from '../core/types'
import { AUTO_PICK_AFTER, PREP_SECONDS, RESULT_SECONDS } from '../data/balance'
import { createStepper } from './loop'
import type { Store } from './store'

/** 한 장면에서 흘려보내는 최대 시간. 화면을 오래 비워도 준비 시간이 한꺼번에 지나가지 않게 한다. */
const MAX_FRAME_MS = 250

export interface Outcome extends BattleReward {
  won: boolean
  stage: number
  wave: number
  /** 연속 도전이 저절로 올린 레벨 수 */
  levelUps: number
}

interface Tools {
  moment(): Moment
  /** 판마다 새로 받는 난수 씨앗 */
  seed(): number
}

/** 출전 준비, 전투, 결과로 이어지는 흐름. 화면이 매 장면 advance를 부른다. */
export class Session {
  phase: 'prep' | 'battle' | 'result' = 'prep'
  plan!: StagePlan
  /** 준비하는 동안에는 나갈 팀이 서 있는 빈 전장이다 */
  battle!: Battle
  outcome: Outcome | null = null
  onEvents: (b: Battle, events: BattleEvent[]) => void = () => {}

  private seed!: number
  private readonly stepper = createStepper()
  private left = 0
  private editing = false
  private lastState: GameState
  private lastDay: string
  private lastOffers: Battle['offers'] | null = null

  constructor(private readonly store: Store, private readonly tools: Tools) {
    this.lastState = store.state
    this.lastDay = this.today()
    this.prepare()
    store.subscribe(() => this.follow())
  }

  /** 저절로 넘어갈 때까지 남은 시간(초). 기다리는 중이면 null */
  get countdown(): number | null {
    if (this.phase === 'prep') return this.editing ? null : this.left
    if (this.phase === 'result') return this.store.state.settings.autoContinue ? this.left : null
    return null
  }

  /** 자동 선택이 고를 카드. 고르는 중이 아니거나 꺼져 있으면 null */
  get autoIndex(): number | null {
    const { autoCard, cardStyle } = this.store.state.settings
    return this.battle.status === 'choosing' && autoCard ? autoPick(this.battle.offers, cardStyle) : null
  }

  /** 다음 칸까지 온 정도(초). 총알을 부드럽게 그릴 때 쓴다 */
  get lead(): number {
    return this.phase === 'battle' && this.battle.status === 'running' ? this.stepper.fraction / 30 : 0
  }

  /** scale은 검사할 때만 쓰는 빨리 감기 배수다. 출전 준비는 감지 않는다. 저절로 나가기 전에 버튼을 누를 틈이 있어야 한다 */
  advance(ms: number, scale = 1): void {
    const real = Math.min(ms, MAX_FRAME_MS) / 1000
    if (this.phase === 'battle') return this.fight(ms, real * scale, scale)
    if (this.countdown === null) return
    this.left = Math.max(0, this.left - (this.phase === 'prep' ? real : real * scale))
    if (this.left > 0) return
    if (this.phase === 'prep') this.go()
    else this.next()
  }

  go(): void {
    this.phase = 'battle'
    this.editing = false
    this.deploy()
  }

  /** 결과를 닫고 다음 판을 준비한다. */
  next(): void {
    this.prepare()
  }

  editTeam(editing: boolean): void {
    if (this.phase !== 'prep' || editing === this.editing) return
    this.editing = editing
    this.left = PREP_SECONDS
  }

  /** 직접 고른 팀은 자동 편성이 다시 바꾸지 않는다. */
  setTeam(team: CompanionId[]): void {
    this.store.dispatch({ type: 'set', settings: { autoTeam: false } })
    this.store.dispatch({ type: 'set-team', team })
  }

  recommendTeam(): void {
    this.store.dispatch({ type: 'set', settings: { autoTeam: true } })
    this.store.dispatch({ type: 'set-team', team: bestTeam(this.store.state, this.plan) })
  }

  pick(index: number): void {
    pickCard(this.battle, index)
  }

  reroll(): void {
    rerollCards(this.battle)
  }

  private prepare(): void {
    this.seed = this.tools.seed()
    this.phase = 'prep'
    this.editing = false
    this.outcome = null
    this.left = PREP_SECONDS
    this.plan = rollStage(this.store.state.bestStage + 1, createRng(this.seed))
    if (this.store.state.settings.autoTeam) {
      this.store.dispatch({ type: 'set-team', team: bestTeam(this.store.state, this.plan) })
    }
    this.deploy()
  }

  private input() {
    return buildBattleInput(this.store.state, this.plan, this.seed, this.tools.moment())
  }

  private deploy(): void {
    this.battle = createBattle(this.input())
  }

  private today(): string {
    const { now, tz } = this.tools.moment()
    return dayKey(now, tz)
  }

  /** 강화, 장비, 미션으로 능력치가 바뀌거나 새 날이 되면 지금 판에 반영한다. */
  private follow(): void {
    const [was, is] = [this.lastState, this.store.state]
    const day = this.today()
    const newDay = day !== this.lastDay
    this.lastState = is
    this.lastDay = day
    const keys = ['dog', 'companions', 'team', 'items', 'equipped', 'missions'] as const
    if (!newDay && keys.every((k) => was[k] === is[k])) return
    if (this.phase === 'prep') this.deploy()
    else if (this.phase === 'battle') applyStats(this.battle, this.input())
  }

  private fight(ms: number, seconds: number, scale: number): void {
    const b = this.battle
    if (b.status === 'choosing') return this.choose(seconds)
    const steps = this.stepper.advance(ms, this.store.state.settings.speed, scale)
    for (let i = 0; i < steps && b.status === 'running'; i++) this.onEvents(b, step(b))
    if (b.status === 'won' || b.status === 'lost') this.finish(b.status === 'won')
  }

  private choose(seconds: number): void {
    const { offers } = this.battle
    if (this.autoIndex === null || offers !== this.lastOffers) {
      this.lastOffers = this.autoIndex === null ? null : offers
      this.left = AUTO_PICK_AFTER
    }
    if (this.autoIndex === null) return
    this.left -= seconds
    if (this.left <= 0) this.pick(this.autoIndex)
  }

  private finish(won: boolean): void {
    const { stage } = this.plan
    const { wave } = this.battle
    const { gold, shards } = battleReward(this.store.state, stage, wave, won)
    const before = totalLevels(this.store.state)
    this.phase = 'result'
    this.left = RESULT_SECONDS
    this.store.dispatch({ type: 'battle-end', stage, wave, won })
    this.outcome = { won, stage, wave, gold, shards, levelUps: totalLevels(this.store.state) - before }
  }
}

function totalLevels(s: GameState): number {
  return [...Object.values(s.dog), ...Object.values(s.companions).map((c) => c.level)].reduce((a, b) => a + b, 0)
}
