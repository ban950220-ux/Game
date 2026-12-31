export type Element = 'water' | 'fire' | 'wood' | 'earth' | 'electric'
export const COMPANION_IDS = [
  'chick', 'sparrow', 'cat', 'owl', 'worm', 'mole', 'raccoon', 'gorilla', 'turtle', 'vacuum',
  'fox', 'parrot', 'hedgehog', 'squirrel', 'duck',
] as const
export type CompanionId = (typeof COMPANION_IDS)[number]
export type UnitId = 'dog' | CompanionId
