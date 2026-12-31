import { createBattle, STEPS_PER_SEC, step } from '../src/core/battle/battle'
import { autoPick, pickCard } from '../src/core/battle/cards'
import { unlockedSkills } from '../src/data/companions'
import type { Battle, BattleEvent, BattleInput, StagePlan, UnitStats } from '../src/core/battle/types'
import type { Element, UnitId } from '../src/core/types'

export const HUGE = 1e6
const ELEMENT_OF: Record<UnitId, Element | null> = {
  dog: null, chick: 'fire', sparrow: 'wood', cat: 'electric', owl: 'water', worm: 'wood', mole: 'earth',
  raccoon: 'water', gorilla: 'fire', turtle: 'earth', vacuum: 'electric',
  fox: 'fire', parrot: 'electric', hedgehog: 'earth', squirrel: 'wood', duck: 'water',
}

export function makeUnit(id: UnitId, over: Partial<UnitStats> = {}): UnitStats {
  return { id, element: ELEMENT_OF[id], attack: 10, attacksPerSec: 1, critChance: 0, level: 1, star: 1, skills: [], ...over }
}

export function makePlan(over: Partial<StagePlan> = {}): StagePlan {
  return { stage: 1, elements: ['water', 'electric'], midBoss: { kind: 'blanket', element: 'water' }, mainBoss: null, ...over }
}

type InputOver = Partial<Omit<BattleInput, 'units'>> & { units?: (UnitId | UnitStats)[]; attack?: number }

export function makeInput({ units = ['dog', 'cat', 'owl'], attack = 10, ...over }: InputOver = {}): BattleInput {
  return {
    seed: 1, plan: makePlan(), wallHp: 200, rerolls: 2,
    units: units.map((u) => (typeof u === 'string' ? makeUnit(u, { attack }) : u)),
    ...over,
  }
}

/** 적이 스스로 나오지 않는 빈 전장. 적을 직접 놓고 규칙 하나만 볼 때 쓴다. */
export function emptyField(over: InputOver = {}): Battle {
  const b = createBattle(makeInput({ units: [], wallHp: 1e9, ...over }))
  b.wave = 1
  b.nextWaveAt = Infinity
  b.queue = [{ at: Infinity, kind: 'dust', element: 'fire', role: 'normal', x: 0 }]
  return b
}

export function run(b: Battle, seconds: number): BattleEvent[] {
  const events: BattleEvent[] = []
  for (let i = 0; i < Math.round(seconds * STEPS_PER_SEC); i++) events.push(...step(b))
  return events
}

/** 끝날 때까지 카드를 자동으로 고르며 돌린다. 게임 시간 20분이 지나도 안 끝나면 실패로 본다. */
export function playToEnd(input: BattleInput): { battle: Battle; events: BattleEvent[] } {
  const battle = createBattle(input)
  const events: BattleEvent[] = []
  for (let i = 0; i < 20 * 60 * STEPS_PER_SEC; i++) {
    if (battle.status === 'won' || battle.status === 'lost') return { battle, events }
    if (battle.status === 'choosing') pickCard(battle, autoPick(battle.offers, 'balanced'))
    events.push(...step(battle))
  }
  throw new Error(`20분이 지나도 끝나지 않았다 (웨이브 ${battle.wave}, 남은 적 ${battle.enemies.length})`)
}

/** 레벨에 맞게 해금된 스킬까지 갖춘 팀. */
export function teamAt(levels: Partial<Record<UnitId, number>>): UnitStats[] {
  return Object.entries(levels).map(([id, level]) =>
    makeUnit(id as UnitId, { level, skills: unlockedSkills(id as UnitId, level) }))
}

/** 카드를 고르는 중인 판. */
export function choosing(over: InputOver = {}): Battle {
  const b = emptyField({ units: teamAt({ dog: 40, owl: 40, cat: 40 }), ...over })
  b.xp = 1e4
  run(b, 0.1)
  return b
}
