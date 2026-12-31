import { useState } from 'preact/hooks'
import { allMissions, canCheck, dayKey, missionsDone, type MissionDay } from '../../core/missions'
import { MISSION } from '../../data/balance'
import type { Track } from '../../data/milestones'
import { BUFF_TEXT } from '../../data/missions'
import { useGame } from '../game-context'
import { GiftLine } from '../GiftLine'
import { Gem, Paw } from '../icons'
import { Choice } from '../Toggle'

const DAYS = [['today', '오늘'], ['yesterday', '어제']] as const

export function Mission() {
  const { state, at, dispatch, show } = useGame()
  const [day, setDay] = useState<MissionDay>('today')
  const today = dayKey(at.now, at.tz)
  const done = missionsDone(state, day, today)
  const reward = done.length === MISSION.perDay - 1 ? MISSION.gems + MISSION.fullBonus : MISSION.gems
  const refund = done.length === MISSION.perDay ? MISSION.gems + MISSION.fullBonus : MISSION.gems
  return (
    <div class="scroll">
      <header>
        <h2>{day === 'today' ? '오늘의 미션' : '어제의 미션'}</h2>
        <span class="paws" data-testid="paws" role="img" aria-label={`${MISSION.perDay}칸 중 ${done.length}칸`}>
          {Array.from({ length: MISSION.perDay }, (_, i) => <Paw key={i} on={i < done.length} />)}
        </span>
        <Choice label="날짜" kind="tab" options={DAYS} value={day} onChange={(d) => setDay(d)} />
      </header>
      {allMissions(state).map((m) => {
        const count = done.filter((id) => id === m.id).length
        const open = canCheck(state, m.id, day, today)
        const buff = BUFF_TEXT[m.buff]
        return (
          <div class={`row mission ${count ? 'done' : ''}`} key={m.id} data-testid={`mission-${m.id}`}>
            <div>
              <b>{m.name}</b><small>{m.rule}</small>
              <p>{day === 'yesterday' ? '보석만 받아요' : count ? `${buff} 적용 중` : `하면 ${buff}`}</p>
              {m.custom && <button class="text" onClick={() => show({ kind: 'remove-mission', mission: m })}>지우기</button>}
            </div>
            {count > 0 && (
              <button
                class="undo" disabled={state.gems < refund} title={state.gems < refund ? '받은 보석을 이미 써서 되돌릴 수 없어요' : undefined}
                onClick={() => dispatch({ type: 'undo-mission', id: m.id, day, at })}
              ><span class="stamp" aria-hidden="true">{Array.from({ length: count }, (_, i) => <Paw key={i} />)}</span>되돌리기</button>
            )}
            {open && (
              <button class="ok" onClick={() => dispatch({ type: 'check-mission', id: m.id, day, at })}>
                {count ? '한 번 더' : '완료'}<span><Gem />{reward}</span>
              </button>
            )}
            {!m.custom && <GiftLine track={m.id as Track} label="지금까지" />}
          </div>
        )
      })}
      {(state.missions.custom.length > 0 || state.missions.total.custom > 0) && (
        <div class="row mission"><GiftLine track="custom" label="나만의 미션을 모두 합쳐" /></div>
      )}
      <button class="text center" onClick={() => show({ kind: 'mission-form' })}>나만의 미션 추가</button>
      <p class="note">
        {done.length === MISSION.perDay ? '네 칸을 다 채웠어요. ' : `네 칸을 다 채우면 보석 ${MISSION.fullBonus}개를 더 받아요. `}
        {day === 'today' ? '새벽 4시에 새 하루가 시작돼요.' : '깜빡한 미션은 다음 날까지 체크할 수 있어요.'}
      </p>
    </div>
  )
}
