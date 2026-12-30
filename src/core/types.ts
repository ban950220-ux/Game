export type Element = 'water' | 'fire' | 'wood' | 'earth' | 'electric'
export const COMPANION_IDS = ['chick', 'sparrow', 'cat', 'owl', 'worm', 'mole'] as const
export type CompanionId = (typeof COMPANION_IDS)[number]
export type UnitId = 'dog' | CompanionId
