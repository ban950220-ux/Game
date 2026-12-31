import { expect, test } from 'vitest'
import type { BossId, EnemyKind } from '../../src/core/battle/types'
import { spawnEnemy } from '../../src/core/battle/waves'
import { BOSS_ACT } from '../../src/data/balance'
import { ELEMENT_IDS } from '../../src/data/elements'
import { BOSSES, ENEMIES } from '../../src/data/enemies'
import { PLACE_IDS } from '../../src/data/places'
import { foeSprite, roomSprite } from '../../src/view/foeLook'
import { ITEMS, SLOTS, type ItemKind } from '../../src/data/items'
import { dogLayers, spriteUrl } from '../../src/view/sprites'
import { COMPANION_IDS } from '../../src/core/types'
import { emptyField } from '../helpers'

test('모든 동료는 저마다 그림이 있다', () => {
  expect(new Set(COMPANION_IDS.map(spriteUrl)).size).toBe(15)
})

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

test('우산, 작심삼일, 만사귀찮 대왕은 지금 상태가 그림에 보인다', () => {
  const umbrella = spawnEnemy(emptyField(), { kind: 'umbrella', element: 'wood' })
  expect(foeSprite(umbrella)).toBe('umbrella-wood')
  expect(foeSprite({ ...umbrella, blocks: 0 })).toBe('umbrella-flipped-wood')
  const boss = (id: BossId, acts: number) => foeSprite({ ...spawnEnemy(emptyField(), { kind: 'blanket', element: 'earth', role: 'mainBoss', boss: id }), acts })
  expect([0, 1, 2, 3].map((n) => boss('three-days', n))).toEqual(['three-days-earth', 'three-days-1-earth', 'three-days-2-earth', 'three-days-3-earth'])
  expect([0, 1, 2].map((n) => boss('lazy-king', n))).toEqual(['lazy-king-earth', 'lazy-king-guard-earth', 'lazy-king-rush-earth'])
  for (const n of [0, 1, 2, 3]) expect(spriteUrl(boss('three-days', n))).toBeTruthy()
  for (const n of [0, 1, 2]) expect(spriteUrl(boss('lazy-king', n))).toBeTruthy()
  for (const element of ELEMENT_IDS) expect(spriteUrl(`umbrella-flipped-${element}`)).toBeTruthy()
})

test('장소마다 보통 방과 긴 방 그림이 있다', () => {
  for (const id of PLACE_IDS) for (const tall of [false, true]) expect(spriteUrl(roomSprite(id, tall))).toBeTruthy()
})

test('총과 목에 두르는 것은 어떤 짝이든 강아지 그림에 나타난다', () => {
  const of = (slot: string) => (Object.keys(ITEMS) as ItemKind[]).filter((k) => ITEMS[k].slot === slot)
  expect(of('gun')).toHaveLength(5)
  expect(of('scarf')).toHaveLength(5)
  for (const gun of of('gun')) {
    for (const scarf of [null, ...of('scarf')]) {
      for (const mood of ['idle', 'worry', 'win'] as const) {
        const layers = dogLayers(mood, { gun, scarf })
        for (const name of layers) expect(spriteUrl(name), name).toBeTruthy()
        expect(layers[0]).toBe(`dog-${mood}`)
        expect(layers.join(' ')).toContain(scarf ?? 'none')
        if (mood !== 'win') expect(layers.at(-1)).toBe(`dog-gun-${gun}`)
      }
    }
  }
  expect(dogLayers('nap', { gun: 'bone-pistol', scarf: 'red-scarf' })).toEqual(['dog-nap'])
})

test('총이 없는 기록에서는 권총을 든 모습으로 보인다', () => {
  expect(dogLayers('idle', { gun: null, scarf: null })).toEqual(['dog-idle', 'dog-neck-none', 'dog-gun-bone-pistol'])
})

test('모든 장비는 목록에 쓸 그림이 있다', () => {
  for (const kind of Object.keys(ITEMS)) expect(spriteUrl(`item-${kind}`), kind).toBeTruthy()
  expect(SLOTS).toHaveLength(3)
})
