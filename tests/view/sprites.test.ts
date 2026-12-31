import { expect, test } from 'vitest'
import type { BossId, EnemyKind } from '../../src/core/battle/types'
import { spawnEnemy } from '../../src/core/battle/waves'
import { BOSS_ACT } from '../../src/data/balance'
import { ELEMENT_IDS } from '../../src/data/elements'
import { BOSSES, ENEMIES } from '../../src/data/enemies'
import { PLACE_IDS } from '../../src/data/places'
import { foeSprite, roomSprite } from '../../src/view/foeLook'
import { spriteUrl } from '../../src/view/sprites'
import { emptyField } from '../helpers'

test('모든 적과 보스는 속성마다 그림이 있다', () => {
  for (const element of ELEMENT_IDS) {
    for (const kind of Object.keys(ENEMIES) as EnemyKind[]) {
      const e = spawnEnemy(emptyField(), { kind, element })
      for (const hp of [e.maxHp, e.maxHp * 0.1]) expect(spriteUrl(foeSprite({ ...e, hp }))).toBeTruthy()
    }
    for (const boss of Object.keys(BOSSES) as BossId[]) {
      const e = spawnEnemy(emptyField(), { kind: 'blanket', element, role: 'mainBoss', boss })
      for (const age of [0, BOSS_ACT.sofa.down + 1]) expect(spriteUrl(foeSprite({ ...e, age }))).toBeTruthy()
    }
  }
})

test('쿠션이 막는 동안과 아닌 동안의 그림이 다르다', () => {
  const potato = spawnEnemy(emptyField(), { kind: 'potato', element: 'fire' })
  expect(foeSprite(potato)).toBe('potato-fire')
  expect(foeSprite({ ...potato, hp: potato.maxHp * 0.4 })).toBe('potato-bare-fire')
  const sofa = spawnEnemy(emptyField(), { kind: 'blanket', element: 'wood', role: 'mainBoss', boss: 'cozy-sofa' })
  expect(foeSprite(sofa)).toBe('cozy-sofa-wood')
  expect(foeSprite({ ...sofa, age: BOSS_ACT.sofa.down + 1 })).toBe('cozy-sofa-guard-wood')
})

test('장소마다 보통 방과 긴 방 그림이 있다', () => {
  for (const id of PLACE_IDS) for (const tall of [false, true]) expect(spriteUrl(roomSprite(id, tall))).toBeTruthy()
})
