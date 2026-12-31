import { GACHA, TEAM } from '../data/balance'
import { PULLED_ITEMS, type Grade } from '../data/items'
import { goldForHours } from './economy'
import { metCompanions } from './friends'
import { addItem } from './items'
import { createRng, type Rng } from './rng'
import { newCompanion, type GameState, type Item } from './state'
import { ownedCompanions } from './team'
import type { CompanionId } from './types'

export type Pull =
  | { type: 'companion'; id: CompanionId; isNew: boolean; guaranteed: boolean }
  | { type: 'item'; item: Item }
  | { type: 'shards'; id: CompanionId; amount: number }
  | { type: 'gold'; amount: number }

interface Result {
  state: GameState
  pulls: Pull[]
}

/** 보석을 내고 뽑는다. 모자라면 아무 일도 없다. */
export function pullGacha(s: GameState, count: 1 | 10): Result {
  const price = GACHA.price * count
  if (s.gems < price) return { state: s, pulls: [] }
  return pullTimes({ ...s, gems: s.gems - price }, count)
}

/** 처음 한 번만 여는 무료 10번. 새 동료가 하나도 없으면 마지막 하나를 새 동료로 바꾼다. */
export function openWelcome(s: GameState): Result {
  if (s.welcomed) return { state: s, pulls: [] }
  const start = { ...s, welcomed: true }
  const first = pullTimes(start, GACHA.welcomeCount - 1)
  const strangers = (of: GameState) => metCompanions(s.bestStage).filter((id) => !of.companions[id])
  const missing = strangers(first.state)
  if (missing.length < strangers(s).length || missing.length === 0) {
    const last = pullTimes(first.state, 1)
    return { state: last.state, pulls: [...first.pulls, ...last.pulls] }
  }
  const rng = createRng(first.state.rng)
  const last = giveCompanion(first.state, rng.pick(missing), false)
  return { state: { ...last.state, rng: rng.state }, pulls: [...first.pulls, last.pull] }
}

function pullTimes(s: GameState, count: number): Result {
  const rng = createRng(s.rng)
  const pulls: Pull[] = []
  for (let i = 0; i < count; i++) {
    const { state, pull } = pullOnce(s, rng)
    s = state
    pulls.push(pull)
  }
  return { state: { ...s, rng: rng.state }, pulls }
}

type One = { state: GameState; pull: Pull }

function pullOnce(s: GameState, rng: Rng): One {
  const count = s.pity.count + 1
  if (count >= GACHA.pity) return giveCompanion({ ...s, pity: { ...s.pity, count: 0 } }, s.pity.target, true)
  s = { ...s, pity: { ...s.pity, count } }
  switch (rng.weighted(Object.entries(GACHA.rates) as [keyof typeof GACHA.rates, number][])) {
    case 'companion':
      return giveCompanion(s, rng.pick(metCompanions(s.bestStage)), false)
    case 'item': {
      const grade = rng.weighted(GACHA.itemGrades.map((w, g) => [g as Grade, w] as const))
      const { state, item } = addItem(s, rng.pick(PULLED_ITEMS), grade)
      return { state, pull: { type: 'item', item } }
    }
    case 'shards': {
      const id = rng.pick(ownedCompanions(s))
      const amount = GACHA.shards[0] + rng.int(GACHA.shards[1] - GACHA.shards[0] + 1)
      const c = s.companions[id]!
      const companions = { ...s.companions, [id]: { ...c, shards: c.shards + amount } }
      return { state: { ...s, companions }, pull: { type: 'shards', id, amount } }
    }
    case 'gold': {
      const amount = goldForHours(s, GACHA.goldHours)
      return { state: { ...s, gold: s.gold + amount }, pull: { type: 'gold', amount } }
    }
  }
}

/** 처음 만난 동료는 팀에 빈자리가 있으면 바로 들어간다. */
function giveCompanion(s: GameState, id: CompanionId, guaranteed: boolean): One {
  const owned = s.companions[id]
  const companion = owned ? { ...owned, copies: owned.copies + 1 } : newCompanion()
  const team = !owned && s.team.length < TEAM.size ? [...s.team, id] : s.team
  return {
    state: { ...s, team, companions: { ...s.companions, [id]: companion } },
    pull: { type: 'companion', id, isNew: !owned, guaranteed },
  }
}
