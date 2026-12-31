import { metCompanions } from '../../core/friends'
import { UNITS } from '../../data/companions'
import { spriteUrl } from '../../view/sprites'
import { Dialog } from '../Dialog'
import { ElementIcon } from '../ElementIcon'
import { useGame } from '../game-context'

export function Target() {
  const { state, dispatch, show } = useGame()
  return (
    <Dialog title="확정으로 받을 동료" onClose={() => show(null)}>
      <p>지금까지 센 횟수는 그대로예요.</p>
      <div class="targets">
        {metCompanions(state.bestStage).map((id) => (
          <button
            key={id} aria-pressed={state.pity.target === id}
            onClick={() => { dispatch({ type: 'set-target', id }); show(null) }}
          >
            <img src={spriteUrl(id)} alt="" /><ElementIcon element={UNITS[id].element!} size={24} />
            <b>{UNITS[id].name}</b><small>{state.companions[id] ? `${state.companions[id]!.star}성` : '새 친구'}</small>
          </button>
        ))}
      </div>
    </Dialog>
  )
}
