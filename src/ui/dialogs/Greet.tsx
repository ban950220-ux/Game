import { useEffect } from 'preact/hooks'
import { LINK } from '../../data/balance'
import { JOINS, UNITS } from '../../data/companions'
import { LINKS } from '../../data/links'
import { spriteUrl } from '../../view/sprites'
import { Dialog } from '../Dialog'
import { ElementIcon } from '../ElementIcon'
import { withObject } from '../format'
import { useGame } from '../game-context'

/** 새 동료가 합류했을 때의 인사. 여럿이면 만난 순서대로 한 마리씩 */
export function Greet() {
  const { state, dispatch, play } = useGame()
  const id = state.greet[0]!
  useEffect(() => play('level'), [])
  const { name, element } = UNITS[id]
  const link = LINKS.find(({ pair }) => pair.includes(id))
  const mate = link?.pair.find((p) => p !== id)
  return (
    <Dialog title="새 친구가 찾아왔어요" class="center greet">
      <span class="guest"><img class="big" src={spriteUrl(id)} alt="" /><ElementIcon element={element!} size={34} /></span>
      <h3>{name} <small>Lv.{state.companions[id]!.level}</small></h3>
      <p>{JOINS.find((j) => j.id === id)?.role}</p>
      {link && mate && (
        <p class="mate"><img src={spriteUrl(mate)} alt="" />{UNITS[mate].name}와 함께 {LINK.level}레벨이 되면 링크 {withObject(link.name)} 써요</p>
      )}
      <button class="main" onClick={() => dispatch({ type: 'greeted' })}>{state.greet.length > 1 ? '다음 친구 만나기' : '반가워요'}</button>
    </Dialog>
  )
}
