import type { BattleInput } from '../src/core/battle/types'
import type { UnitId } from '../src/core/types'
import { UNIT } from '../src/data/balance'
import { unlockedSkills, UNITS } from '../src/data/companions'

const TEAM: UnitId[] = ['dog', 'cat', 'owl', 'chick', 'worm']

/** 규칙을 시험해 볼 중간쯤 자란 팀과 정해진 적 */
const DEMO = { stage: 8, attackLevel: 3, skillLevel: 10, wallHp: 200, rerolls: 2 }

export function practiceBattle(seed: number): BattleInput {
  return {
    seed,
    plan: {
      stage: DEMO.stage,
      elements: ['water', 'electric'],
      midBoss: { kind: 'blanket', element: 'water' },
      mainBoss: null,
    },
    wallHp: DEMO.wallHp,
    rerolls: DEMO.rerolls,
    units: TEAM.map((id) => {
      const { attack, attacksPerSec, critChance } = UNIT[id]
      return {
        id, element: UNITS[id].element, attacksPerSec, critChance, star: 1, level: DEMO.skillLevel,
        attack: attack * UNIT.perLevel ** (DEMO.attackLevel - 1),
        skills: unlockedSkills(id, DEMO.skillLevel),
      }
    }),
  }
}
