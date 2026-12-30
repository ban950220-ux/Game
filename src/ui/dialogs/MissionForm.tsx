import { useState } from 'preact/hooks'
import { dayKey, missionsDone } from '../../core/missions'
import { BUFF_TEXT, type BuffKind, type MissionDef } from '../../data/missions'
import { Dialog } from '../Dialog'
import { useGame } from '../game-context'
import { Choice } from '../Toggle'

const BUFFS = Object.entries(BUFF_TEXT) as [BuffKind, string][]

export function MissionForm() {
  const { dispatch, show } = useGame()
  const [name, setName] = useState('')
  const [rule, setRule] = useState('')
  const [buff, setBuff] = useState<BuffKind>('dogAttack')
  const close = () => show(null)
  return (
    <Dialog title="나만의 미션" onClose={close}>
      <form onSubmit={(e) => { e.preventDefault(); dispatch({ type: 'add-mission', name, rule, buff }); close() }}>
        <label>이름<input value={name} maxLength={14} placeholder="물 마시기" onInput={(e) => setName(e.currentTarget.value)} /></label>
        <label>완료 기준<input value={rule} maxLength={16} placeholder="2리터" onInput={(e) => setRule(e.currentTarget.value)} /></label>
        <h3>하면 받는 효과</h3>
        <Choice label="효과" kind="radio" options={BUFFS} value={buff} onChange={(b) => setBuff(b)} />
        <div class="pair-buttons">
          <button type="button" onClick={close}>취소</button>
          <button class="gold" disabled={!name.trim()}>추가하기</button>
        </div>
      </form>
    </Dialog>
  )
}

export function ConfirmRemove({ mission }: { mission: MissionDef }) {
  const { state, at, dispatch, show } = useGame()
  const active = missionsDone(state, 'today', dayKey(at.now, at.tz)).includes(mission.id)
  const close = () => show(null)
  return (
    <Dialog title={`'${mission.name}' 지우기`} onClose={close}>
      <p>미션 목록에서 지워요. 이미 받은 보석과 발도장은 그대로 남아요.{active && ' 오늘 받고 있는 효과는 바로 사라져요.'}</p>
      <div class="pair-buttons">
        <button onClick={close}>취소</button>
        <button class="gold" onClick={() => { dispatch({ type: 'remove-mission', id: mission.id }); close() }}>지우기</button>
      </div>
    </Dialog>
  )
}
