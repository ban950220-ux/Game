import type { Battle, CardOffer } from '../core/battle/types'
import { UNITS } from '../data/companions'
import { spriteUrl } from '../view/sprites'
import { ElementIcon } from './ElementIcon'

const TAGS = { new: '새 능력', upgrade: '강화', link: '링크', filler: '보너스' }

interface Props {
  battle: Battle
  /** 자동 선택이 고를 카드. 꺼져 있으면 없다 */
  autoIndex: number | null
  /** 자동으로 고를 때까지 남은 시간(초) */
  autoSeconds: number
  onPick(index: number): void
  onReroll(): void
}

export function CardPicker({ battle, autoIndex, autoSeconds, onPick, onReroll }: Props) {
  return (
    <div class="picker">
      <h2><b class="level">레벨 {battle.level}</b> 능력을 하나 고르세요</h2>
      <div class="cards">
        {battle.offers.map((offer, i) => (
          <button
            key={offer.id}
            data-testid="card"
            class={`card ${autoIndex === i ? 'auto' : ''}`}
            style={{ '--wait': `${autoSeconds}s` }}
            onClick={() => onPick(i)}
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
      <button class="reroll" disabled={battle.rerollsLeft === 0} onClick={onReroll}>
        다시 뽑기 {battle.rerollsLeft}번 남음
      </button>
    </div>
  )
}

function Portrait({ offer }: { offer: CardOffer }) {
  const { owner, element } = offer
  const sprite = !owner ? 'dog-win' : owner === 'dog' ? 'dog-idle' : owner
  return (
    <span class="portrait">
      <img src={spriteUrl(sprite)} alt={owner ? UNITS[owner].name : ''} />
      {element && <ElementIcon element={element} size={30} />}
    </span>
  )
}
