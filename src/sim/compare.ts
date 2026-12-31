import { createBattle, step } from '../core/battle/battle'
import { autoPick, pickCard } from '../core/battle/cards'
import type { BattleInput, BossId, StagePlan, UnitStats } from '../core/battle/types'
import { itemBonus } from '../core/items'
import { createRng } from '../core/rng'
import { rollStage } from '../core/stage'
import type { CompanionId } from '../core/types'
import { DIFFICULTY, ENEMY_DAMAGE, ENEMY_HP, UNIT, WAVE } from '../data/balance'
import { UNITS, unlockedSkills } from '../data/companions'
import { ELEMENT_IDS } from '../data/elements'
import { ITEMS, type ItemKind } from '../data/items'

export interface CompareJob {
  stage: number
  team: CompanionId[]
  /** 그 스테이지의 적에게 맞춘 힘의 배수 */
  power: number
  seeds: number
  level?: number
  star?: number
  /** 영웅 등급으로 끼운 장비 */
  item?: ItemKind
  boss?: BossId
}

export interface CompareResult {
  winRate: number
  /** 버틴 웨이브의 평균. 이긴 판은 남은 방어선만큼 1까지 더 친다 */
  waves: number
  minutes: number
}

/** 같은 힘으로 여러 판을 해서 팀, 총, 장소, 보스의 차이만 본다. */
export function compare({ stage, team, power, seeds, level = 40, star = 3, item, boss }: CompareJob): CompareResult {
  const total = { won: 0, waves: 0, minutes: 0 }
  for (let seed = 1; seed <= seeds; seed++) {
    const rolled = rollStage(stage, createRng(seed))
    const plan: StagePlan = boss ? { ...rolled, mainBoss: { id: boss, element: createRng(seed + 1e6).pick(ELEMENT_IDS) } } : rolled
    const units = unitsAt(team, DIFFICULTY * power * ENEMY_HP.perStage ** (stage - 1), level, star)
    const input: BattleInput = { seed, plan, units, rerolls: 2, wallHp: 60 * DIFFICULTY * power * ENEMY_DAMAGE.perStage ** (stage - 1) }
    if (item) wear(input, item)
    const b = createBattle(input)
    while (b.status === 'running' || b.status === 'choosing') {
      if (b.status === 'running') step(b)
      else pickCard(b, autoPick(b.offers, 'balanced'))
    }
    const won = b.status === 'won'
    total.won += won ? 1 : 0
    total.waves += won ? WAVE.count + b.wallHp / b.wallMaxHp : b.wave
    total.minutes += b.time / 60
  }
  return { winRate: total.won / seeds, waves: total.waves / seeds, minutes: total.minutes / seeds }
}

function wear(input: BattleInput, kind: ItemKind): void {
  const { stat, gun, pad } = ITEMS[kind]
  const by = itemBonus({ kind, grade: 2 })
  const [dog, ...friends] = input.units as [UnitStats, ...UnitStats[]]
  if (gun) input.gun = gun
  if (pad) input.pad = { kind: pad, grade: 2 }
  if (stat === 'attack') dog.attack *= 1 + by
  if (stat === 'speed') dog.attacksPerSec *= 1 + by
  if (stat === 'crit') dog.critChance += by
  if (stat === 'wall') input.wallHp *= 1 + by
  if (stat === 'friends') for (const f of friends) f.attack *= 1 + by
}

function unitsAt(team: CompanionId[], scale: number, level: number, star: number): UnitStats[] {
  return (['dog', ...team] as const).map((id) => ({
    ...UNIT[id], id, element: UNITS[id].element, level, star,
    attack: UNIT[id].attack * scale, skills: unlockedSkills(id, level),
  }))
}
