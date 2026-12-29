import { ELEMENT } from '../data/balance'
import type { Element } from './types'

/** 화살표 방향으로 강하다: 물 → 불 → 나무 → 흙 → 전기 → 물 */
const BEATS: Record<Element, Element> = {
  water: 'fire',
  fire: 'wood',
  wood: 'earth',
  earth: 'electric',
  electric: 'water',
}

export function elementMultiplier(attacker: Element | null, defender: Element): number {
  if (!attacker) return 1
  if (BEATS[attacker] === defender) return ELEMENT.strong
  if (BEATS[defender] === attacker) return ELEMENT.weak
  return 1
}
