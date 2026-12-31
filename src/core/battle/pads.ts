import { ITEM } from '../../data/balance'
import { attackOf, damageEnemy } from './combat'
import { mend } from './tricks'
import type { Battle, BattleEvent, Enemy } from './types'

/** 푹신 방석: 웨이브를 넘길 때마다 방어선을 채운다. 가득 차서 넘친 양을 준다. */
export function restOnPad(b: Battle, events: BattleEvent[]): number {
  if (b.pad?.kind !== 'puffy' || b.wave <= 1) return 0
  events.push({ type: 'pad-heal' })
  return mend(b, b.wallMaxHp * ITEM.pad.puffy[b.pad.grade])
}

/** 지압 매트: 방어선을 때린 적이 강아지 공격력만큼 되돌려받는다. */
export function pressBack(b: Battle, e: Enemy, events: BattleEvent[]): void {
  const dog = b.pad?.kind === 'pressure' && b.units.find((u) => u.id === 'dog')
  if (!dog) return
  damageEnemy(b, e, attackOf(b, dog) * ITEM.pad.pressure[b.pad!.grade], { unit: 'dog', element: dog.element, crit: false }, events)
}
