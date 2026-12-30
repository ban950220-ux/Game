import { ITEM } from '../data/balance'
import { ITEMS, SLOTS, type Grade, type ItemKind, type Slot } from '../data/items'
import type { GameState, Item } from './state'

const LEGENDARY: Grade = 3

export const isEquipped = (s: GameState, uid: string) => SLOTS.some((slot) => s.equipped[slot] === uid)

export const equippedItem = (s: GameState, slot: Slot) => s.items.find((i) => i.uid === s.equipped[slot]) ?? null

export function addItem(s: GameState, kind: ItemKind, grade: Grade): { state: GameState; item: Item } {
  const item = { uid: `i${s.nextId}`, kind, grade }
  return { state: { ...s, nextId: s.nextId + 1, items: [...s.items, item] }, item }
}

/** 이름과 등급이 같은 것 3개를 한 등급 위 1개로 합친다. 끼고 있는 것은 재료로 쓰지 않는다. */
export function mergeAll(s: GameState): GameState {
  for (let grade: Grade = 0; grade < LEGENDARY; grade++) {
    for (const kind of Object.keys(ITEMS) as ItemKind[]) {
      const same = s.items.filter((i) => i.kind === kind && i.grade === grade && !isEquipped(s, i.uid))
      const made = Math.floor(same.length / ITEM.mergeCount)
      if (made === 0) continue
      const used = new Set(same.slice(0, made * ITEM.mergeCount).map((i) => i.uid))
      s = { ...s, items: s.items.filter((i) => !used.has(i.uid)) }
      for (let n = 0; n < made; n++) s = addItem(s, kind, (grade + 1) as Grade).state
    }
  }
  return s
}

export function equip(s: GameState, uid: string): GameState {
  const item = s.items.find((i) => i.uid === uid)
  return item ? { ...s, equipped: { ...s.equipped, [ITEMS[item.kind].slot]: uid } } : s
}

/** 칸마다 등급이 가장 높은 것을 낀다. 등급이 같으면 지금 낀 것을 그대로 둔다. */
export function equipBest(s: GameState): GameState {
  for (const slot of SLOTS) {
    const top = s.items
      .filter((i) => ITEMS[i.kind].slot === slot)
      .reduce<Item | null>((best, i) => (!best || i.grade > best.grade ? i : best), null)
    if (top && top.grade > (equippedItem(s, slot)?.grade ?? -1)) s = equip(s, top.uid)
  }
  return s
}

export interface EquipBonus {
  attack: number
  wall: number
  speed: number
  idle: number
  gun: 'single' | 'spread'
}

export function equipBonus(s: GameState): EquipBonus {
  const bonus: EquipBonus = { attack: 0, wall: 0, speed: 0, idle: 0, gun: 'single' }
  for (const slot of SLOTS) {
    const item = equippedItem(s, slot)
    if (!item) continue
    bonus[ITEMS[item.kind].stat] += ITEM.bonus[item.grade]
    if (item.kind === 'snack-shotgun') bonus.gun = 'spread'
  }
  return bonus
}
