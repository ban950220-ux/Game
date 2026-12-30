import type { Element } from '../core/types'
import { ELEMENTS } from '../data/elements'
import { ELEMENT_ICONS } from '../view/elementIcons'

export function ElementIcon({ element, size = 24 }: { element: Element; size?: number }) {
  return (
    <svg class="element" width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={ELEMENTS[element].name}>
      <circle cx="24" cy="24" r="21.5" fill={ELEMENTS[element].color} stroke="#2c1d3a" stroke-width="4" />
      <path d={ELEMENT_ICONS[element]} fill="#fff" transform="translate(24 24) scale(.68) translate(-24 -24)" />
    </svg>
  )
}
