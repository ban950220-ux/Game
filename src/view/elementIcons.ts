import type { Element } from '../core/types'

/** 48x48 안에 그리는 속성 표시. 색을 못 봐도 모양으로 구분한다. */
export const ELEMENT_ICONS: Record<Element, string> = {
  water: 'M24 7C32 18 37 24 37 30a13 13 0 01-26 0C11 24 16 18 24 7z',
  fire: 'M25 6c2 8 11 12 11 23a12 12 0 01-24 0c0-6 3-9 5-13 2 3 3 4 5 5 1-5 1-10 3-15z',
  earth: 'M7 37l11-19 7 10 5-7 11 16z',
  wood: 'M38 9C19 9 9 18 11 33c14 3 26-5 27-24z',
  electric: 'M27 6L12 27h10l-3 15 17-22H25z',
}
