import type { Pull } from '../../core/gacha'
import { GACHA } from '../../data/balance'
import { UNITS } from '../../data/companions'
import { GRADES, ITEMS } from '../../data/items'
import { spriteUrl } from '../../view/sprites'
import { Dialog } from '../Dialog'
import { formatNumber } from '../format'
import { useGame } from '../game-context'
import { Coin, Gem } from '../icons'
import { usePull } from '../usePull'

export function Pulls({ pulls, title }: { pulls: Pull[]; title: string }) {
  const { state, show } = useGame()
  const pull = usePull()
  const again = pulls.length === 10 ? 10 : 1
  const close = () => show(null)
  return (
    <Dialog title={title} class="center" onClose={close}>
      <ul class={`pulls ${pulls.length === 1 ? 'one' : ''}`}>
        {pulls.map((p, i) => <li key={i} data-testid="pull" class={toneOf(p)} style={{ animationDelay: `${i * 60}ms` }}><Prize pull={p} /></li>)}
      </ul>
      <div class="pair-buttons">
        {state.gems >= GACHA.price * again && (
          <button onClick={() => pull(again)}>{again}번 더 뜯기 <span><Gem />{GACHA.price * again}</span></button>
        )}
        <button class="gold" onClick={close}>확인</button>
      </div>
    </Dialog>
  )
}

const toneOf = (p: Pull) => (p.type === 'companion' ? 'friend' : p.type === 'item' ? `grade-${p.item.grade}` : 'plain')

function Prize({ pull: p }: { pull: Pull }) {
  switch (p.type) {
    case 'companion':
      return <><img src={spriteUrl(p.id)} alt="" /><b>{UNITS[p.id].name}</b><small>{p.isNew ? '새 친구' : '같은 동료 1명'}</small></>
    case 'item':
      return <><img src={spriteUrl(`item-${p.item.kind}`)} alt="" /><b>{ITEMS[p.item.kind].name}</b><small>{GRADES[p.item.grade]}</small></>
    case 'shards':
      return <><img src={spriteUrl(p.id)} alt="" /><b>{UNITS[p.id].name}</b><small>조각 {p.amount}개</small></>
    case 'gold':
      return <><Coin /><b>골드</b><small>{formatNumber(p.amount)}</small></>
  }
}
