import { useState } from 'preact/hooks'
import { exportBackup, readBackup } from '../../app/backup'
import type { Settings as SettingsState } from '../../core/state'
import { Dialog } from '../Dialog'
import { ago } from '../format'
import { useGame } from '../game-context'
import { CARD_STYLES } from '../labels'
import { Choice, Toggle } from '../Toggle'

type Switches = { [K in keyof SettingsState]: SettingsState[K] extends boolean ? K : never }[keyof SettingsState]

const SWITCHES: [Switches, string, string][] = [
  ['autoContinue', '연속 도전', '이기면 다음 판으로, 지면 저절로 강화하고 다시 도전해요'],
  ['autoTeam', '자동 편성', '판마다 이번 적에게 맞는 팀으로 바꿔요'],
  ['autoCard', '카드 자동 선택', '2초 뒤에 알아서 골라요'],
  ['sound', '소리', '효과음을 들려줘요'],
  ['keepAwake', '화면 켜 두기', '게임을 보는 동안 화면이 꺼지지 않아요'],
]

export function Settings() {
  const { state, store, cloud, at, dispatch, show } = useGame()
  const [problem, setProblem] = useState('')
  const { settings } = state
  const { rescue } = store
  const set = (s: Partial<SettingsState>) => dispatch({ type: 'set', settings: s })
  const load = async (input: HTMLInputElement) => {
    const file = input.files?.[0]
    // 같은 파일을 다시 골라도 알 수 있게 비운다
    input.value = ''
    if (!file) return
    const result = await readBackup(file).catch(() => null)
    if (!result) setProblem('파일을 열지 못했어요. 기기에 내려받은 뒤 다시 골라 주세요.')
    else if (result.ok) show({ kind: 'import', backup: result.state })
    else if (result.reason === 'newer-version') setProblem('더 새로운 버전에서 만든 백업이에요. 게임을 새로고침한 뒤 다시 해 주세요.')
    else setProblem('이 게임의 백업 파일이 아니에요. 지금 기록은 그대로예요.')
  }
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
      {cloud && (
        <div class="line">
          <div>
            <strong>이어하기</strong>
            <p>{cloud.link ? `켜져 있어요. 마지막 저장: ${ago(at.now - cloud.link.savedAt)}` : '코드를 만들어 두면 다른 기기에서 이어서 할 수 있어요'}</p>
          </div>
          <button class="small" aria-label="이어하기 열기" onClick={() => show({ kind: 'cloud' })}>열기</button>
        </div>
      )}
      <div class="line backup">
        <div>
          <strong>백업</strong>
          <p>{cloud?.link ? '파일로도 남겨 둘 수 있어요' : '기록은 이 기기에만 저장돼요. 폰을 바꾸기 전에 파일로 옮겨 두세요'}</p>
        </div>
        <div class="pair-buttons">
          <button onClick={() => exportBackup(state, new Date())}>백업 만들기</button>
          <label class="button">백업 불러오기<input type="file" accept=".json,application/json" onChange={(e) => load(e.currentTarget)} /></label>
        </div>
        {rescue && <button class="text" onClick={() => show({ kind: 'import', backup: rescue, rescue: true })}>바꾸기 전의 이전 기록 되살리기</button>}
        {problem && <p class="problem" role="alert">{problem}</p>}
      </div>
      <button class="main" onClick={() => show(null)}>닫기</button>
    </Dialog>
  )
}
