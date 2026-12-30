import { useState } from 'preact/hooks'
import { stageName } from '../../core/stage'
import type { GameState } from '../../core/state'
import { Dialog } from '../Dialog'
import { formatNumber } from '../format'
import { useGame } from '../game-context'
import { Coin, Gem } from '../icons'

export function ImportBackup({ backup }: { backup: GameState }) {
  const { state, store, show } = useGame()
  const [failed, setFailed] = useState(false)
  const close = () => show(null)
  const replace = () => {
    if (store.restore(backup)) location.reload()
    else setFailed(true)
  }
  return (
    <Dialog title="이 백업으로 바꿀까요?" onClose={close}>
      <Record name="백업" s={backup} />
      <Record name="지금 기록" s={state} />
      {failed
        ? <p class="problem" role="alert">바꾸지 못했어요. 기기의 저장 공간을 확인해 주세요.</p>
        : <p>바꾸면 지금 기록 대신 백업에서 이어서 해요.</p>}
      <div class="pair-buttons">
        <button onClick={close}>취소</button>
        <button class="gold" onClick={replace}>바꾸기</button>
      </div>
    </Dialog>
  )
}

function Record({ name, s }: { name: string; s: GameState }) {
  return (
    <div class="line">
      <div><strong>{name}</strong><p>{s.bestStage ? `${stageName(s.bestStage)} 통과` : '아직 통과한 스테이지가 없어요'}</p></div>
      <span class="holdings"><Coin />{formatNumber(s.gold)}<Gem />{formatNumber(s.gems)}</span>
    </div>
  )
}
