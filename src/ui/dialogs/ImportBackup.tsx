import { useState } from 'preact/hooks'
import type { GameState } from '../../core/state'
import { Dialog } from '../Dialog'
import { useGame } from '../game-context'
import { RecordLine } from '../RecordLine'

/** 백업 파일이나 남겨 둔 이전 기록(rescue)으로 바꾼다 */
export function ImportBackup({ backup, rescue }: { backup: GameState; rescue?: true }) {
  const { state, store, show } = useGame()
  const [failed, setFailed] = useState(false)
  const close = () => show(null)
  const replace = () => {
    if (store.restore(backup)) location.reload()
    else setFailed(true)
  }
  return (
    <Dialog title={rescue ? '이전 기록을 되살릴까요?' : '이 백업으로 바꿀까요?'} onClose={close}>
      <RecordLine name={rescue ? '이전 기록' : '백업'} s={backup} />
      <RecordLine name="지금 기록" s={state} />
      {failed
        ? <p class="problem" role="alert">바꾸지 못했어요. 기기의 저장 공간을 확인해 주세요.</p>
        : <p>바꾸면 {rescue ? '이전 기록' : '백업'}에서 이어서 해요. 지금 기록은 설정에서 다시 되살릴 수 있어요.</p>}
      <div class="pair-buttons">
        <button onClick={close}>취소</button>
        <button class="gold" onClick={replace}>바꾸기</button>
      </div>
    </Dialog>
  )
}
