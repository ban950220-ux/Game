import { useEffect, useState } from 'preact/hooks'
import { FAST } from '../app/params'
import type { CardOffer } from '../core/battle/types'
import { AUTO_PICK_AFTER } from '../data/balance'
import { UNITS } from '../data/companions'
import { dogLayers, layered, spriteUrl } from '../view/sprites'
import { ElementIcon } from './ElementIcon'
import { useGame } from './game-context'
import { CARD_STYLES } from './labels'
import { Choice, Toggle } from './Toggle'

const TAGS = { new: '새 능력', upgrade: '강화', link: '링크', filler: '보너스' }
/** 메뉴를 누르려던 손이 갑자기 뜬 카드를 고르지 않게, 뜬 직후의 누름은 무시한다 */
const IGNORE_MS = 350

export function CardPicker() {
  const { session, state, refresh, dispatch, play } = useGame()
  const { battle, autoIndex } = session
  const { autoCard, cardStyle } = state.settings
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setReady(true), IGNORE_MS)
    return () => clearTimeout(timer)
  }, [])
  const pick = (index: number) => {
    if (!ready) return
    play('tap')
    session.pick(index)
    refresh()
  }
  return (
    <div class="picker">
      <h2><b class="level">레벨 {battle.level}</b> 능력을 하나 고르세요</h2>
      <div class="cards">
        {battle.offers.map((offer, i) => (
          <button
            key={offer.id} data-testid="card" aria-disabled={!ready} class={`card ${autoIndex === i ? 'auto' : ''}`}
            style={{ '--wait': `${AUTO_PICK_AFTER / FAST}s` }} onClick={() => pick(i)}
          >
            <span class={`tag ${offer.kind}`}>
              {TAGS[offer.kind]}{offer.kind === 'upgrade' && ` ${offer.rank}단계`}
            </span>
            <Portrait offer={offer} />
            <strong>{offer.name}</strong>
            <span class="desc">{offer.desc}</span>
            {offer.matchup === 'good' && <span class="match good">이번 적에게 유리</span>}
            {offer.matchup === 'bad' && <span class="match bad">이번 적에게 불리</span>}
          </button>
        ))}
      </div>
      <button class="reroll" disabled={battle.rerollsLeft === 0} onClick={() => { session.reroll(); refresh() }}>
        다시 뽑기 {battle.rerollsLeft}번 남음
      </button>
      <div class="line">
        <strong>자동 선택</strong>
        {autoCard ? (
          <Choice
            label="자동 선택 성향" kind="radio" options={CARD_STYLES} value={cardStyle}
            onChange={(cardStyle) => dispatch({ type: 'set', settings: { cardStyle } })}
          />
        ) : <p>직접 고를 때까지 기다려요</p>}
        <Toggle label="자동 선택" on={autoCard} onChange={(autoCard) => dispatch({ type: 'set', settings: { autoCard } })} />
      </div>
    </div>
  )
}

function Portrait({ offer: { owner, element, pair } }: { offer: CardOffer }) {
  const { look } = useGame()
  if (pair) {
    return <span class="portrait pair">{pair.map((id) => <img key={id} src={spriteUrl(id)} alt={UNITS[id].name} />)}</span>
  }
  const sprites = !owner ? dogLayers('win', look) : owner === 'dog' ? dogLayers('idle', look) : [owner]
  return (
    <span class="portrait">
      <img {...layered(sprites)} alt={owner ? UNITS[owner].name : ''} />
      {element && <ElementIcon element={element} size={30} />}
    </span>
  )
}
