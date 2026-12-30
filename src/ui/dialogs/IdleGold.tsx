import { useEffect, useReducer } from 'preact/hooks'
import { currentMoment } from '../../app/clock'
import { pendingIdle } from '../../core/game'
import { IDLE } from '../../data/balance'
import { spriteUrl } from '../../view/sprites'
import { Dialog } from '../Dialog'
import { formatNumber } from '../format'
import { useGame } from '../game-context'
import { Coin } from '../icons'

export function IdleGold({ onDone }: { onDone(): void }) {
  const { state, store, play } = useGame()
  // 창을 열어 둔 동안에도 골드는 계속 쌓인다
  const [, tick] = useReducer((n: number, _: void) => n + 1, 0)
  useEffect(() => {
    const timer = setInterval(tick, 1000)
    return () => clearInterval(timer)
  }, [])
  const at = currentMoment()
  const minutes = Math.floor((at.now - state.lastSeen) / 60_000)
  const full = minutes >= IDLE.maxHours * 60
  const receive = () => {
    store.dispatch({ type: 'collect-idle', at: currentMoment() })
    store.save()
    play('coin')
    onDone()
  }
  return (
    <Dialog title="쉬는 동안 모은 골드" class="center">
      <img class="big" src={spriteUrl('dog-nap')} alt="" />
      <p>{full ? `${IDLE.maxHours}시간치를 가득 모았어요` : `${duration(minutes)} 동안 집을 지켰어요`}</p>
      <p class="amount"><Coin />{formatNumber(pendingIdle(state, at))}</p>
      <button class="main" onClick={receive}>받기</button>
    </Dialog>
  )
}

function duration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return [hours && `${hours}시간`, rest && `${rest}분`].filter(Boolean).join(' ')
}
