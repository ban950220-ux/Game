import { useEffect } from 'preact/hooks'
import { dogLayers, spriteUrl } from '../../view/sprites'
import { Dialog } from '../Dialog'
import { useGame } from '../game-context'

/** 집을 다 되찾은 날. 한 번만 나온다. 미션을 했는지는 묻지 않는다 */
export function Walk() {
  const { dispatch, look, play } = useGame()
  useEffect(() => play('won'), [])
  return (
    <Dialog title="집을 다 지켰어요!" class="center walk">
      <div class="scene">
        <img src={spriteUrl('front-door')} alt="활짝 열린 현관문과 맑은 바깥" />
        <span>{dogLayers('win', look).map((name) => <img key={name} src={spriteUrl(name)} alt="" />)}</span>
      </div>
      <p>이제 산책 가요!</p>
      <button class="main" onClick={() => dispatch({ type: 'walk-home' })}>산책 가기</button>
    </Dialog>
  )
}
