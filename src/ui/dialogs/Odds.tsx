import { metCompanions } from '../../core/friends'
import { COMPANION_IDS } from '../../core/types'
import { GACHA, STAR } from '../../data/balance'
import { GRADES, PULLED_ITEMS } from '../../data/items'
import { Dialog } from '../Dialog'
import { useGame } from '../game-context'
import { percent } from '../labels'

const NAMES = { companion: '동료', item: '아이템', shards: '조각 묶음', gold: '골드 묶음' }
const NOTES = {
  item: `장비 ${PULLED_ITEMS.length}가지가 같은 확률로 나와요`,
  shards: `가진 동료의 조각 ${GACHA.shards[0]}~${GACHA.shards[1]}개`, gold: `방치 ${GACHA.goldHours}시간치`,
}

export function Odds() {
  const { state, show } = useGame()
  const met = metCompanions(state.bestStage).length
  const notes = {
    ...NOTES,
    companion: `지금 나올 수 있는 동료 ${met}명이 같은 확률로 나와요${met < COMPANION_IDS.length ? '. 새 동료는 만난 뒤부터 나와요' : ''}`,
  }
  return (
    <Dialog title="확률" onClose={() => show(null)}>
      <ul class="odds">
        {(Object.keys(NAMES) as (keyof typeof NAMES)[]).map((k) => (
          <li key={k}><b>{NAMES[k]} {percent(GACHA.rates[k])}</b><small>{notes[k]}</small></li>
        ))}
      </ul>
      <h3>아이템 등급</h3>
      <ul class="odds grades">
        {GACHA.itemGrades.map((rate, g) => rate > 0 && <li key={g}><b>{GRADES[g]} {percent(rate)}</b></li>)}
      </ul>
      <p>{GACHA.pity}번째에는 골라 둔 동료를 반드시 받아요. 도중에 다른 동료가 나와도 횟수는 그대로 이어져요.</p>
      <p>이미 있는 동료가 나오면 성을 올릴 때 써요. 조각은 {STAR.shardsPerCopy}개를 모으면 같은 동료 1명으로 쳐요.</p>
      <button class="main" onClick={() => show(null)}>닫기</button>
    </Dialog>
  )
}
