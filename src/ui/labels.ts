import type { CardStyle } from '../core/battle/types'

export const CARD_STYLES: [CardStyle, string][] = [['attack', '공격'], ['defense', '방어'], ['balanced', '균형']]
export const percent = (n: number) => `${Math.round(n * 1000) / 10}%`
