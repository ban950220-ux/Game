import type { Gift } from '../../data/milestones'
import { ITEMS } from '../../data/items'
import { spriteUrl } from '../../view/sprites'
import { Dialog } from '../Dialog'
import { useGame } from '../game-context'
import { giftLines } from '../GiftLine'
import { Gem } from '../icons'

/** 방금 받은 선물. 장비는 여기서 바로 낄 수 있다 */
export function GiftBox({ gift, at }: { gift: Gift; at: number }) {
  const { state, dispatch, show } = useGame()
  const close = () => show(null)
  const items = 'gems' in gift ? [] : gift.items.flatMap(({ kind }) => state.items.find((i) => i.kind === kind) ?? [])
  const wear = () => {
    for (const { uid } of items) dispatch({ type: 'equip', uid })
    close()
  }
  return (
    <Dialog title={`${at}번을 채운 선물`} class="center" onClose={close}>
      <div class="presents">
        {'gems' in gift ? <Gem /> : gift.items.map(({ kind }) => <img key={kind} src={spriteUrl(`item-${kind}`)} alt="" />)}
      </div>
      <div>
        {giftLines(gift).map((line, i) => (
          <p key={line}><b>{line}</b>{'items' in gift && <><br />{ITEMS[gift.items[i]!.kind].desc}</>}</p>
        ))}
      </div>
      {items.length > 0 ? (
        <div class="pair-buttons"><button onClick={close}>나중에</button><button class="gold" onClick={wear}>바로 끼우기</button></div>
      ) : <button class="main" onClick={close}>확인</button>}
    </Dialog>
  )
}
