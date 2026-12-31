import { useState } from 'preact/hooks'
import { equipBest, equippedItem, isEquipped, itemBonus, mergeAll } from '../../core/items'
import type { Item } from '../../core/state'
import { ITEM } from '../../data/balance'
import { GRADES, ITEMS, SLOT_NAMES, SLOTS } from '../../data/items'
import { spriteUrl } from '../../view/sprites'
import { useGame } from '../game-context'
import { percent } from '../labels'

const STAT_NAMES = { attack: '공격력', wall: '방어선 체력', speed: '공격 속도', idle: '방치 골드', crit: '치명타', friends: '동료 공격력' }
const effect = (item: Item) => `${STAT_NAMES[ITEMS[item.kind].stat]} +${percent(itemBonus(item))}`
const fullName = ({ kind, grade }: Item) => `${GRADES[grade]} ${ITEMS[kind].name}`

export function Gear() {
  const { state, dispatch } = useGame()
  const [picked, setPicked] = useState<string | null>(null)
  const groups = groupItems(state.items.filter((i) => !isEquipped(state, i.uid)))
  const chosen = groups.find((g) => g[0]!.uid === picked)?.[0]
  return (
    <>
      <div class="slots">
        {SLOTS.map((slot) => {
          const item = equippedItem(state, slot)
          return (
            <div key={slot} class={`slot ${item ? `grade-${item.grade}` : 'none'}`} data-testid={`slot-${slot}`}>
              {item ? (
                <><img src={spriteUrl(`item-${item.kind}`)} alt="" /><b>{ITEMS[item.kind].name}</b><small>{GRADES[item.grade]}. {effect(item)}</small></>
              ) : <><b>{SLOT_NAMES[slot]}</b><small>비어 있어요</small></>}
            </div>
          )
        })}
      </div>
      {chosen && (
        <div class="row picked">
          <div><b>{fullName(chosen)}</b><p>{effect(chosen)}. {ITEMS[chosen.kind].desc}</p></div>
          <button class="gold" onClick={() => { dispatch({ type: 'equip', uid: chosen.uid }); setPicked(null) }}>끼우기</button>
        </div>
      )}
      {groups.length === 0 ? (
        <p class="empty">남는 장비가 없어요. 택배를 뜯으면 총, 스카프, 장난감이 나와요.</p>
      ) : (
        <div class="bag">
          {groups.map((group) => {
            const item = group[0]!
            return (
              <button
                key={`${item.kind}${item.grade}`} class={`item grade-${item.grade}`} aria-pressed={item.uid === picked}
                aria-label={`${fullName(item)} ${group.length}개`} onClick={() => setPicked(item.uid === picked ? null : item.uid)}
              >
                <img src={spriteUrl(`item-${item.kind}`)} alt="" />
                <span>{ITEMS[item.kind].gift ? '선물' : item.grade < GRADES.length - 1 ? `${group.length}/${ITEM.mergeCount}` : group.length}</span>
              </button>
            )
          })}
        </div>
      )}
      <div class="pair-buttons">
        <button disabled={equipBest(state) === state} onClick={() => dispatch({ type: 'equip-best' })}>추천 장착</button>
        <button class="gold" disabled={mergeAll(state) === state} onClick={() => dispatch({ type: 'merge-all' })}>모두 합치기</button>
      </div>
      <p class="note">같은 장비 3개를 합치면 한 등급 올라가요. 남은 것은 같은 칸끼리 3개씩 합쳐서 지금 낀 장비로 만들어요. 끼고 있는 것과 선물은 쓰지 않아요.</p>
    </>
  )
}

/** 이름과 등급이 같은 것끼리 모은다. 칸 순서, 높은 등급 순서로 늘어놓는다. */
function groupItems(items: Item[]): Item[][] {
  const groups = new Map<string, Item[]>()
  for (const item of items) {
    const key = item.kind + item.grade
    groups.set(key, [...(groups.get(key) ?? []), item])
  }
  const order = (i: Item) => SLOTS.indexOf(ITEMS[i.kind].slot) * 1000 + Object.keys(ITEMS).indexOf(i.kind) * 10 - i.grade
  return [...groups.values()].sort((a, b) => order(a[0]!) - order(b[0]!))
}
