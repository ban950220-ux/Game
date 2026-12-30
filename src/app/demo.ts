import type { BattleInput } from '../core/battle/types'
import type { UnitId } from '../core/types'
import { DEMO, UNIT } from '../data/balance'
import { unlockedSkills, UNITS } from '../data/companions'

const TEAM: UnitId[] = ['dog', 'cat', 'owl', 'chick', 'worm']

/** 성장 기능이 생기기 전까지 전투를 시험해 볼 정해진 팀과 적. */
export function demoBattle(seed: number): BattleInput {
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
