import { LINK } from '../../data/balance'
import { LINKS, type LinkDef } from '../../data/links'
import type { UnitStats } from './types'

/** 짝이 모두 출전했고 둘 다 자격 레벨을 넘긴 링크 */
export function activeLinks(team: Pick<UnitStats, 'id' | 'level'>[]): LinkDef[] {
  const ready = (id: string) => team.some((u) => u.id === id && u.level >= LINK.level)
  return LINKS.filter(({ pair }) => pair.every(ready))
}
