import { goldForHours } from '../../core/economy'
import { GACHA, IDLE } from '../../data/balance'
import { UNITS } from '../../data/companions'
import { spriteUrl } from '../../view/sprites'
import { formatNumber } from '../format'
import { useGame } from '../game-context'
import { Coin, Gem } from '../icons'
import { usePull } from '../usePull'

export function Gacha() {
  const { state, dispatch, show } = useGame()
  const pull = usePull()
  const { count, target } = state.pity
  const short = GACHA.price - state.gems
  return (
    <div class="scroll">
      <div class="parcel">
        <img src={spriteUrl('parcel')} alt="" />
        <div>
          <h2>택배 뜯기</h2>
          <p>동료와 장비가 들어 있어요</p>
          <button class="text" onClick={() => show({ kind: 'odds' })}>확률 보기</button>
        </div>
      </div>
      <div class="row pity" data-testid="pity">
        <img src={spriteUrl(target)} alt="" />
        <div>
          <b>{UNITS[target].name}</b>
          <p>{GACHA.pity - count}번 더 뜯으면 확정</p>
          <div class="bar"><i style={{ width: `${(count / GACHA.pity) * 100}%` }} /></div>
        </div>
        <button onClick={() => show({ kind: 'target' })}>변경</button>
      </div>
      <div class="pair-buttons tall buy">
        <button disabled={state.gems < GACHA.price} onClick={() => pull(1)}>1번 뜯기<span><Gem />{GACHA.price}</span></button>
        <button class="gold" disabled={state.gems < GACHA.price * 10} onClick={() => pull(10)}>10번 뜯기<span><Gem />{GACHA.price * 10}</span></button>
      </div>
      <button class="wide-button" disabled={state.gems < IDLE.buyGems} onClick={() => dispatch({ type: 'buy-idle' })}>
        방치 {IDLE.buyHours}시간치 받기 <span><Coin />{formatNumber(goldForHours(state, IDLE.buyHours))}</span><span><Gem />{IDLE.buyGems}</span>
      </button>
      <p class="note">{short > 0 ? `보석이 ${short}개 모자라요. ` : ''}보석은 산책, 운동, 책읽기, 청소 같은 미션으로만 받아요.</p>
    </div>
  )
}
