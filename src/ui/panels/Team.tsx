import { useState } from 'preact/hooks'
import { activeLinks } from '../../core/battle/links'
import { goldForHours, upgradeCost } from '../../core/economy'
import { metCompanions } from '../../core/friends'
import { canStarUp, copiesNeeded, copiesReady } from '../../core/stars'
import { matchup } from '../../core/team'
import { COMPANION_IDS, type CompanionId } from '../../core/types'
import { LINK, STAR, TEAM } from '../../data/balance'
import { companionSkills, JOINS, UNITS } from '../../data/companions'
import { LINKS } from '../../data/links'
import { PLACES } from '../../data/places'
import { SPECIALS } from '../../data/specials'
import { spriteUrl } from '../../view/sprites'
import { ElementIcon } from '../ElementIcon'
import { formatNumber } from '../format'
import { useGame } from '../game-context'
import { Coin, Lock, Stars } from '../icons'
import { Toggle } from '../Toggle'

const MATCH = { good: '유리', bad: '불리', even: null }

export function Team() {
  const [opened, setOpened] = useState<CompanionId | null>(null)
  return (
    <div class="scroll">
      {opened ? <Detail id={opened} onBack={() => setOpened(null)} /> : <Members onOpen={setOpened} />}
    </div>
  )
}

function Members({ onOpen }: { onOpen(id: CompanionId): void }) {
  const { state, session, refresh } = useGame()
  const { team } = state
  const met = metCompanions(state.bestStage)
  const preparing = session.phase === 'prep'
  const links = LINKS.filter(({ pair }) => pair.every((id) => team.includes(id)))
  const active = activeLinks(team.map((id) => ({ id, level: state.companions[id]!.level })))
  const toggle = (id: CompanionId, on: boolean) => {
    session.editTeam(true)
    session.setTeam(on ? [...team, id] : team.filter((t) => t !== id))
    refresh()
  }
  return (
    <>
      <header>
        <h2>출전할 동료 <small>{team.length}/{TEAM.size}</small></h2>
        <button onClick={() => { session.recommendTeam(); refresh() }} aria-pressed={state.settings.autoTeam}>추천 팀으로</button>
      </header>
      <div class="members">
        {COMPANION_IDS.map((id) => {
          const c = state.companions[id]
          const { name, element } = UNITS[id]
          const join = JOINS.find((j) => j.id === id)
          if (!c && join && !met.includes(id)) {
            return (
              <div class="member away" key={id} data-testid={`member-${id}`}>
                <img src={spriteUrl(id)} alt="" /><small>{PLACES[join.place].name}에서 만나요</small>
              </div>
            )
          }
          if (!c) {
            return (
              <div class="member away" key={id} data-testid={`member-${id}`}>
                <img src={spriteUrl(id)} alt="" /><b>{name}</b><small>아직 못 만났어요</small>
              </div>
            )
          }
          const on = team.includes(id)
          const match = preparing ? MATCH[matchup(element, session.plan)] : null
          return (
            <div class={`member ${on ? 'on' : ''}`} key={id} data-testid={`member-${id}`}>
              <button class="face" onClick={() => onOpen(id)} aria-label={`${name} 자세히`}>
                <img src={spriteUrl(id)} alt="" />
                <ElementIcon element={element!} size={24} />
                {match && <span class={`match ${match === '유리' ? 'good' : 'bad'}`}>{match}</span>}
                {canStarUp(state, id) && <i class="dot" />}
                <b>{name}</b>
                <small>Lv.{c.level}</small>
                <Stars count={c.star} />
              </button>
              <Toggle label={`${name} 출전`} on={on} disabled={!on && team.length >= TEAM.size} onChange={(v) => toggle(id, v)} />
            </div>
          )
        })}
      </div>
      {links.map((link) => (
        <p class="note" key={link.id}>
          <b>링크 {link.name}</b> {active.includes(link) ? link.desc : `${link.pair.map((id) => UNITS[id].name).join(', ')} 둘 다 ${LINK.level}레벨이 되면 카드로 나와요`}
        </p>
      ))}
      <p class="note">
        {state.settings.autoTeam ? '판마다 이번 적에게 맞는 팀으로 저절로 바꿔요. 직접 바꾸면 자동 편성이 꺼져요.' : '고른 팀이 그대로 나가요.'}
        {!preparing && ' 지금 바꾸면 다음 판부터 나가요.'}
      </p>
    </>
  )
}

function Detail({ id, onBack }: { id: CompanionId; onBack(): void }) {
  const { state, dispatch } = useGame()
  const c = state.companions[id]!
  const { name, element } = UNITS[id]
  const target = { kind: 'companion', id } as const
  const cost = upgradeCost(target, c.level)
  const special = SPECIALS[id]
  const extra = copiesReady(c)
  return (
    <>
      <div class="profile">
        <button class="back" onClick={onBack} aria-label="동료 목록으로">
          <svg class="ic" viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
        <span class="photo"><img src={spriteUrl(id)} alt="" /><ElementIcon element={element!} size={28} /></span>
        <div><h2>{name} <small>Lv.{c.level}</small></h2><Stars count={c.star} /></div>
      </div>
      <div class="pair-buttons tall">
        <button class="gold" disabled={state.gold < cost} onClick={() => dispatch({ type: 'upgrade', target })}>
          레벨 올리기<span><Coin />{formatNumber(cost)}</span>
        </button>
        {c.star < STAR.max ? (
          <button disabled={!canStarUp(state, id)} onClick={() => dispatch({ type: 'star-up', id })}>
            {c.star + 1}성으로 올리기<span>같은 동료 {copiesReady(c)} / {copiesNeeded(c.star)}</span>
          </button>
        ) : (
          <button disabled={extra === 0} onClick={() => dispatch({ type: 'exchange-extra', id })}>
            남는 동료 {extra}명 바꾸기<span><Coin />{formatNumber(goldForHours(state, STAR.extraHours) * extra)}</span>
          </button>
        )}
      </div>
      <p class="note">조각 {c.shards}개 있어요. {STAR.shardsPerCopy}개면 같은 동료 1명으로 쳐요.</p>
      <div class="skills">
        {companionSkills(id).map((s) => {
          const open = c.level >= s.unlockLevel
          return (
            <div class="skill" key={s.id} data-testid={`skill-${s.id}`} data-open={open}>
              <i>{s.unlockLevel}</i><div><b>{s.name}</b><p>{s.desc}</p></div>{!open && <Lock />}
            </div>
          )
        })}
        {LINKS.filter((l) => l.pair.includes(id)).map((l) => {
          const other = l.pair.find((p) => p !== id)!
          const open = l.pair.every((p) => (state.companions[p]?.level ?? 0) >= LINK.level)
          return (
            <div class="skill link" key={l.id} data-open={open}>
              <img src={spriteUrl(other)} alt="" />
              <div><b>{l.name}</b><p>{UNITS[other].name}와 함께 {LINK.level}레벨</p></div>{!open && <Lock />}
            </div>
          )
        })}
        <div class="skill special" data-testid="special" data-open={c.star >= 3}>
          <i>3성</i>
          <div><b>특수 스킬 {special.name}</b><p>{special.star3}. 카드 없이 항상 작동해요</p><p>5성이 되면 {special.star5}</p></div>
          {c.star < 3 && <Lock />}
        </div>
      </div>
    </>
  )
}
