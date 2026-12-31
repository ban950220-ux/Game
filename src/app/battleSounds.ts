import type { BattleEvent } from '../core/battle/types'
import type { Action } from '../core/game'
import type { SoundName } from './sound'

/** 전투에서 일어난 일에 맞는 소리 */
export function battleSound(e: BattleEvent): SoundName | null {
  switch (e.type) {
    case 'shoot': return e.unit === 'dog' ? 'shot' : null
    case 'kill': case 'pop': return 'pop'
    case 'wall-hit': return 'hurt'
    case 'skill': case 'special': return 'skill'
    case 'level-up': return 'level'
    case 'spawn': return e.role === 'normal' ? null : 'boss'
    case 'revive': case 'boss-act': return 'boss'
    case 'won': return 'won'
    case 'lost': return 'lost'
    default: return null
  }
}

/** 메뉴에서 한 일에 맞는 소리 */
export function actionSound(type: Action['type']): SoundName | null {
  switch (type) {
    case 'upgrade': case 'upgrade-all': case 'buy-idle': case 'exchange-extra': return 'coin'
    case 'check-mission': return 'gem'
    case 'star-up': case 'merge-all': case 'take-gift': return 'level'
    case 'equip': case 'equip-best': case 'set': return 'tap'
    default: return null
  }
}
