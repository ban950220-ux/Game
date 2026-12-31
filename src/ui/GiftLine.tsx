import type { Gift, Track } from '../data/milestones'
import { nextGift } from '../core/milestones'
import { GRADES, ITEMS } from '../data/items'
import { spriteUrl } from '../view/sprites'
import { useGame } from './game-context'
import { Gem } from './icons'

const giftName = (gift: Gift) => ('gems' in gift ? `보석 ${gift.gems}개` : gift.items.map((i) => ITEMS[i.kind].name).join(', '))

/** 지금까지 한 횟수와 다음 선물. 다 채우면 받기 버튼이 된다 */
export function GiftLine({ track, label }: { track: Track; label?: string }) {
  const { state, dispatch, show } = useGame()
  const { at, left, gift } = nextGift(state, track)
  const total = state.missions.total[track]
  const name = giftName(gift)
  const take = () => {
    dispatch({ type: 'take-gift', track })
    show({ kind: 'gift', gift, at })
  }
  return (
    <div class="gift" data-testid={`gift-${track}`}>
      {'gems' in gift ? <Gem /> : <img src={spriteUrl(`item-${gift.items.at(-1)!.kind}`)} alt="" />}
      {left > 0 ? (
        <span>
          {label} {total}번. {left}번 더 하면 {name}
          <i class="track"><i style={{ width: `${Math.min(100, (total / at) * 100)}%` }} /></i>
        </span>
      ) : (
        <><span>{label} {total}번! {name}</span><button onClick={take}>선물 받기</button></>
      )}
    </div>
  )
}

export function giftLines(gift: Gift): string[] {
  return 'gems' in gift ? [giftName(gift)] : gift.items.map((i) => `${GRADES[i.grade]} ${ITEMS[i.kind].name}`)
}
