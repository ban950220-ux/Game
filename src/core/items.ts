import { ITEM } from '../data/balance'
import { ITEMS, PULLED_ITEMS, SLOTS, type Grade, type GunKind, type ItemKind, type Slot } from '../data/items'
import type { PadStats } from './battle/types'
import type { GameState, Item } from './state'

/** 전설은 3개씩 합치지 않고 칸 강화에 쓴다 */
const MERGED = [0, 1, 2] as const
const LEGEND = 3

export const isEquipped = (s: GameState, uid: string) => SLOTS.some((slot) => s.equipped[slot] === uid)

export const equippedItem = (s: GameState, slot: Slot) => s.items.find((i) => i.uid === s.equipped[slot]) ?? null

export function addItem(s: GameState, kind: ItemKind, grade: Grade): { state: GameState; item: Item } {
  const item = { uid: `i${s.nextId}`, kind, grade }
  return { state: { ...s, nextId: s.nextId + 1, items: [...s.items, item] }, item }
}

/**
 * 등급이 같은 것 3개를 한 등급 위 1개로 합친다. 이름이 같은 것부터 합치고, 남은 것은 같은 칸끼리 합쳐 지금 낀 것으로 만든다.
 * 이름이 같은 전설은 하나만 남기고 그 칸을 강화한다. 끼고 있는 것과 선물은 재료로 쓰지 않는다.
 */
export function mergeAll(s: GameState): GameState {
  for (const grade of MERGED) {
    for (const kind of PULLED_ITEMS) s = mergeThrees(s, grade, (i) => i.kind === kind, () => kind)
    for (const slot of SLOTS) {
      const worn = equippedItem(s, slot)
      s = mergeThrees(s, grade, (i) => ITEMS[i.kind].slot === slot, (first) => (worn && !ITEMS[worn.kind].gift ? worn.kind : first.kind))
    }
  }
  return PULLED_ITEMS.reduce(strengthen, s)
}

/** 남는 전설 하나마다 그 칸을 +1 한다. 다 강화했으면 남겨 둔다. */
function strengthen(s: GameState, kind: ItemKind): GameState {
  const { slot } = ITEMS[kind]
  const same = s.items.filter((i) => i.kind === kind && i.grade === LEGEND)
  const kept = same.find((i) => isEquipped(s, i.uid)) ?? same[0]
  const used = same.filter((i) => i !== kept).slice(0, ITEM.plusMax - s.plus[slot])
  if (used.length === 0) return s
  return { ...s, items: s.items.filter((i) => !used.includes(i)), plus: { ...s.plus, [slot]: s.plus[slot] + used.length } }
}

function mergeThrees(s: GameState, grade: Grade, pick: (i: Item) => boolean, result: (first: Item) => ItemKind): GameState {
  const spare = s.items.filter((i) => i.grade === grade && !ITEMS[i.kind].gift && !isEquipped(s, i.uid) && pick(i))
  for (let n = 0; n + ITEM.mergeCount <= spare.length; n += ITEM.mergeCount) {
    const used = spare.slice(n, n + ITEM.mergeCount)
    s = { ...s, items: s.items.filter((i) => !used.includes(i)) }
    s = addItem(s, result(used[0]!), (grade + 1) as Grade).state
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

/** 그 장비가 올려 주는 비율. plus는 끼운 칸의 강화 */
export const itemBonus = ({ kind, grade }: Pick<Item, 'kind' | 'grade'>, plus = 0) =>
  (ITEM.bonus[grade] + ITEM.plus * plus) * (ITEMS[kind].stat === 'friends' ? ITEM.friends : 1)

export type EquipBonus = Record<(typeof ITEMS)[ItemKind]['stat'], number> & { gun: GunKind; pad?: PadStats }

export function equipBonus(s: GameState): EquipBonus {
  const bonus: EquipBonus = { attack: 0, wall: 0, speed: 0, idle: 0, crit: 0, friends: 0, gun: 'single' }
  for (const slot of SLOTS) {
    const item = equippedItem(s, slot)
    if (!item) continue
    const { stat, gun, pad } = ITEMS[item.kind]
    bonus[stat] += itemBonus(item, s.plus[slot])
    if (gun) bonus.gun = gun
    if (pad) bonus.pad = { kind: pad, grade: item.grade }
  }
  return bonus
}
