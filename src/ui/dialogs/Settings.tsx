import type { Settings as SettingsState } from '../../core/state'
import { Dialog } from '../Dialog'
import { useGame } from '../game-context'
import { CARD_STYLES } from '../labels'
import { Choice, Toggle } from '../Toggle'

type Switches = { [K in keyof SettingsState]: SettingsState[K] extends boolean ? K : never }[keyof SettingsState]

const SWITCHES: [Switches, string, string][] = [
  ['autoContinue', '연속 도전', '이기면 다음 판으로, 지면 저절로 강화하고 다시 도전해요'],
  ['autoTeam', '자동 편성', '판마다 이번 적에게 맞는 팀으로 바꿔요'],
  ['autoCard', '카드 자동 선택', '2초 뒤에 알아서 골라요'],
  ['keepAwake', '화면 켜 두기', '게임을 보는 동안 화면이 꺼지지 않아요'],
]

export function Settings() {
  const { state, dispatch, show } = useGame()
  const { settings } = state
  const set = (s: Partial<SettingsState>) => dispatch({ type: 'set', settings: s })
  return (
    <Dialog title="설정" onClose={() => show(null)}>
      {SWITCHES.map(([key, name, desc]) => (
        <div class="line" key={key}>
          <div><strong>{name}</strong><p>{desc}</p></div>
          <Toggle label={name} on={settings[key]} onChange={(on) => set({ [key]: on })} />
        </div>
      ))}
      <div class="line">
        <strong>자동 선택 성향</strong>
        <Choice label="자동 선택 성향" kind="radio" options={CARD_STYLES} value={settings.cardStyle} onChange={(cardStyle) => set({ cardStyle })} />
      </div>
      <button class="main" onClick={() => show(null)}>닫기</button>
    </Dialog>
  )
}
