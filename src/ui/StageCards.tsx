import { newFoes, nextMainBoss, stageName } from '../core/stage'
import { matchup } from '../core/team'
import type { CompanionId, Element } from '../core/types'
import { UNITS } from '../data/companions'
import { ELEMENTS } from '../data/elements'
import { BOSSES, ENEMIES } from '../data/enemies'
import { spriteUrl } from '../view/sprites'
import { ElementIcon } from './ElementIcon'
import { formatNumber } from './format'
import { useGame } from './game-context'
import { Coin } from './icons'

const MATCH_TEXT = { good: '유리', bad: '불리', even: '보통' }

/** 출전 준비: 이번 적과 다음 메인 보스를 알려 준다. */
export function PrepCard({ onTeam }: { onTeam(): void }) {
  const { session, state, refresh } = useGame()
  const { plan, countdown } = session
  const boss = nextMainBoss(plan.stage)
  const left = boss.stage - plan.stage
  const fresh = newFoes(plan.stage)
  return (
    <div class="stage-card" data-testid="prep">
      <div class="stage-head">
        <h2>{stageName(plan.stage)}</h2>
        <ul class="faces" aria-label="나갈 팀">
          {state.team.map((id) => {
            const match = matchup(UNITS[id].element, plan)
            return <li key={id} class={match}><img src={spriteUrl(id)} alt={`${UNITS[id].name} ${MATCH_TEXT[match]}`} /></li>
          })}
        </ul>
      </div>
      <dl class="foes">
        <div data-testid="enemies"><dt>이번에 나올 적</dt><dd>{plan.elements.map((e) => <Named key={e} element={e} />)}</dd></div>
        <div><dt>중간 보스</dt><dd><Named element={plan.midBoss.element} /></dd></div>
      </dl>
      {fresh.length > 0 && (
        <ul class="fresh" aria-label="새로 만나는 적">
          {fresh.map((kind) => (
            <li key={kind}>
              <img src={spriteUrl(`${kind}-${plan.elements[0]}`)} alt="" />
              <span><b>{ENEMIES[kind].name}</b> {ENEMIES[kind].desc}</span>
            </li>
          ))}
        </ul>
      )}
      <p class="boss-line">
        <ElementIcon element={boss.element} size={24} />
        {left === 0
          ? <span><b>메인 보스 {BOSSES[boss.id].name}</b> {BOSSES[boss.id].desc}</span>
          : <span>메인 보스까지 {left}스테이지</span>}
      </p>
      <div class="stage-buttons">
        <button onClick={onTeam}>팀 바꾸기</button>
        <button class="main" onClick={() => { session.go(); refresh() }}>
          바로 출전{countdown !== null && <small>{Math.ceil(countdown)}초 뒤 자동</small>}
        </button>
      </div>
    </div>
  )
}

const Named = ({ element }: { element: Element }) => <span class="named"><ElementIcon element={element} size={26} />{ELEMENTS[element].name}</span>

export function ResultCard() {
  const { session, refresh } = useGame()
  const { outcome, countdown } = session
  if (!outcome) return null
  const { won, stage, wave, gold, levelUps } = outcome
  // 두 보스가 같은 동료의 조각을 주면 한데 모아 보여 준다
  const shards = new Map<CompanionId, number>()
  for (const { id, amount } of outcome.shards) shards.set(id, (shards.get(id) ?? 0) + amount)
  return (
    <div class={`stage-card ${won ? 'won' : 'lost'}`} data-testid="result">
      <h2>{won ? '집을 지켰어요!' : '졸려서 한숨 잘게요'}</h2>
      <p>{won ? `${stageName(stage)} 통과` : `${wave}웨이브까지 버텼어요`}</p>
      <ul class="loot">
        <li><Coin />{formatNumber(gold)}</li>
        {[...shards].map(([id, amount]) => <li key={id}><img src={spriteUrl(id)} alt={UNITS[id].name} />조각 {amount}</li>)}
        {levelUps > 0 && <li>강화 {levelUps}번</li>}
      </ul>
      <button class="main" onClick={() => { session.next(); refresh() }}>
        {won ? '다음 스테이지' : '다시 도전'}{countdown !== null && <small>{Math.ceil(countdown)}초 뒤 자동</small>}
      </button>
    </div>
  )
}
