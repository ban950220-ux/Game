import { stageName } from '../core/stage'
import type { GameState } from '../core/state'
import { formatNumber } from './format'
import { Coin, Gem } from './icons'

/** 어느 기록인지 알아볼 수 있게 간추린 한 줄 */
export function RecordLine({ name, s, when }: { name: string; s: GameState; when?: string }) {
  return (
    <div class="line">
      <div>
        <strong>{name}</strong>
        <p>{s.bestStage ? `${stageName(s.bestStage)} 통과` : '아직 통과한 스테이지가 없어요'}</p>
        <p>동료 {Object.keys(s.companions).length}명{when && `, ${when}`}</p>
      </div>
      <span class="holdings"><Coin />{formatNumber(s.gold)}<Gem />{formatNumber(s.gems)}</span>
    </div>
  )
}
