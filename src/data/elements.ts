import type { Element } from '../core/types'

export const ELEMENTS: Record<Element, { name: string; color: string }> = {
  water: { name: '물', color: '#4aa3f0' },
  fire: { name: '불', color: '#f0603a' },
  wood: { name: '나무', color: '#5db55c' },
  earth: { name: '흙', color: '#b5845a' },
  electric: { name: '전기', color: '#f6c52f' },
}

export const ELEMENT_IDS = Object.keys(ELEMENTS) as Element[]
