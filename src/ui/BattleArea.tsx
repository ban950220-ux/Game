import type { ComponentChildren } from 'preact'
import { useEffect, useReducer, useRef } from 'preact/hooks'
import { battleSound } from '../app/battleSounds'
import { startLoop } from '../app/loop'
import { FAST } from '../app/params'
import { xpNeeded } from '../core/battle/cards'
import type { Battle } from '../core/battle/types'
import { anyGift } from '../core/milestones'
import { placeAt, stageName } from '../core/stage'
import { canStarUp } from '../core/stars'
import { ownedCompanions } from '../core/team'
import { CARD, GACHA, WAVE } from '../data/balance'
import { SKILLS } from '../data/companions'
import { BattleView, VIEW } from '../view/battleView'
import { dogLayers, layered, type SpriteBank } from '../view/sprites'
import { ElementIcon } from './ElementIcon'
import { formatNumber } from './format'
import { useGame, type MenuId } from './game-context'
import { Coin, Expand, Gear, Gem } from './icons'
import { PrepCard, ResultCard } from './StageCards'

const MENUS: [MenuId, string][] = [['upgrade', '강화'], ['team', '팀'], ['mission', '미션'], ['gacha', '뽑기']]

interface Props {
  bank: SpriteBank
  /** 전투를 화면 가득 보는 중인지 */
  wide: boolean
  menu: MenuId
  paused: boolean
  onToggle(): void
  onMenu(id: MenuId): void
  children: ComponentChildren
}

/** 화면 1칸에 그리는 점의 최대 수. 더 촘촘한 폰에서도 눈에 띄는 차이가 없고, 오래 켜 두는 게임이라 배터리를 아낀다 */
const MAX_DENSITY = 2

export function BattleArea({ bank, wide, menu, paused, onToggle, onMenu, children }: Props) {
  const game = useGame()
  const { session, state, look } = game
  const canvas = useRef<HTMLCanvasElement>(null)
  // 전투는 스스로 바뀌는 객체라서, 위쪽 글자는 1초에 10번 따로 다시 그린다
  const [, redraw] = useReducer((n: number, _: void) => n + 1, 0)
  const live = useRef({ game, wide, menu, paused })
  live.current = { game, wide, menu, paused }

  useEffect(() => {
    const el = canvas.current!
    const ctx = el.getContext('2d', { alpha: false })!
    const view = new BattleView(bank)
    let seconds = 0
    session.onEvents = (b, events) => {
      view.handle(b, events, seconds)
      for (const e of events) {
        const sound = battleSound(e)
        if (sound) live.current.game.play(sound)
      }
    }
    let drawnAt = 0
    let [battle, offers, phase, status] = [session.battle, session.battle.offers, session.phase, session.battle.status]
    return startLoop((delta, now) => {
      const { game, wide, menu, paused } = live.current
      seconds = now / 1000
      if (!paused) session.advance(delta, FAST)
      if (battle !== session.battle) view.reset()

      const density = Math.min(MAX_DENSITY, devicePixelRatio)
      const width = Math.round(el.clientWidth * density)
      const height = Math.round(el.clientHeight * density)
      if (el.width !== width || el.height !== height) Object.assign(el, { width, height })
      // 창이 막 열릴 때나 뒤에 숨어 있을 때는 크기가 0일 수 있다. 그때는 그리지 않는다
      if (width > 0 && height > 0) {
        // 크기를 반올림하면 가로와 세로 비율이 조금 어긋난다. 큰 쪽에 맞춰야 빈 줄이 남지 않는다
        const scale = wide ? width / VIEW.width : Math.max(width / VIEW.width, height / VIEW.height)
        view.draw(ctx, session.battle, {
          scale, now: seconds, lead: paused ? 0 : session.lead, look: game.look,
          height: wide ? height / scale : VIEW.height,
          menu: wide ? null : MENUS.findIndex(([id]) => id === menu),
        })
      }

      const b = session.battle
      const changed = battle !== b || offers !== b.offers || phase !== session.phase || status !== b.status
      ;[battle, offers, phase, status] = [b, b.offers, session.phase, b.status]
      if (changed) game.refresh()
      else if (now - drawnAt > 100) redraw()
      else return
      drawnAt = now
    })
  }, [session, bank])

  const b = session.battle
  const fighting = session.phase === 'battle'
  const { speed } = state.settings
  const dots: Partial<Record<MenuId, boolean>> = {
    team: ownedCompanions(state).some((id) => canStarUp(state, id)),
    mission: anyGift(state),
    gacha: state.gems >= GACHA.price,
  }
  return (
    <section
      class="battle" data-testid="battle" data-phase={session.phase} data-status={b.status} data-time={b.time.toFixed(2)}
      data-look={dogLayers('idle', look).join(' ')} data-place={placeAt(b.plan.stage).id}
    >
      <div class="stage">
        <canvas ref={canvas} aria-label="전투 화면" role="img" onClick={onToggle} />
        <nav class="cushions" aria-label="메뉴">
          {MENUS.map(([id, name]) => (
            <button key={id} aria-current={!wide && menu === id ? 'page' : undefined} onClick={() => onMenu(id)}>
              {name}
              {dots[id] && <i class="dot" />}
            </button>
          ))}
        </nav>
      </div>
      <div class="hud">
        <div class="hud-top">
          <span class="chip"><Coin /><b data-testid="gold">{formatNumber(state.gold)}</b></span>
          <span class="chip"><Gem /><b data-testid="gems">{formatNumber(state.gems)}</b></span>
          <button class="hud-button icon first" aria-label={wide ? '작게 보기' : '크게 보기'} onClick={onToggle}><Expand wide={wide} /></button>
          <button class="hud-button icon" aria-label="설정" onClick={() => game.show({ kind: 'settings' })}><Gear /></button>
          <button
            class="hud-button" aria-label={`${speed}배속, 눌러서 바꾸기`}
            onClick={() => game.dispatch({ type: 'set', settings: { speed: speed === 1 ? 2 : 1 } })}
          >{speed}배속</button>
        </div>
        {session.phase === 'prep' && <PrepCard onTeam={() => { onMenu('team'); session.editTeam(true) }} />}
        {session.phase === 'result' && <ResultCard />}
        {fighting && <Meters battle={b} />}
        {fighting && wide && b.status === 'running' && <Learned battle={b} dog={dogLayers('idle', look)} />}
      </div>
      {children}
    </section>
  )
}

function Meters({ battle: b }: { battle: Battle }) {
  const wave = Math.max(1, b.wave)
  return (
    <>
      <Meter class="wave" value={wave / WAVE.count} testId="wave">
        <span>{stageName(b.plan.stage)}</span><span>웨이브 {wave} / {WAVE.count}</span>
      </Meter>
      <div class="hud-bottom">
        <Meter class="wall" value={b.wallHp / b.wallMaxHp} testId="wall">
          <span>방어선 {formatNumber(Math.ceil(b.wallHp))}{b.shield >= 1 && ` + ${formatNumber(b.shield)}`}</span>
        </Meter>
        <Meter class="xp" value={b.xp / xpNeeded(b.level)}><span>레벨 {b.level}</span></Meter>
      </div>
    </>
  )
}

function Meter({ class: name, value, testId, children }: {
  class: string; value: number; testId?: string; children: ComponentChildren
}) {
  return (
    <div class={`meter ${name}`} data-testid={testId}>
      <i style={{ transform: `scaleX(${Math.min(1, Math.max(0, value))})` }} />
      {children}
    </div>
  )
}

/** 이번 판에 배운 능력. 크게 볼 때만 보인다. 적을 가리지 않게 그림과 단계만 작게 늘어놓는다 */
function Learned({ battle, dog }: { battle: Battle; dog: string[] }) {
  const element = battle.units.find((u) => u.id === 'dog')?.element
  const order = battle.units.map((u) => u.id)
  const skills = battle.skills.toSorted((a, b) => order.indexOf(a.owner) - order.indexOf(b.owner))
  return (
    <ul class="learned" aria-label="이번 판에 배운 능력">
      {element && <li><ElementIcon element={element} size={26} /></li>}
      {skills.map((s) => (
        <li key={s.id} class={s.rank === CARD.maxRank ? 'max' : ''}>
          <img {...layered(s.owner === 'dog' ? dog : [s.owner])} alt={`${SKILLS[s.id]!.name} ${s.rank}단계`} />
          <span class="rank" aria-hidden="true">{Array.from({ length: CARD.maxRank }, (_, i) => <i key={i} class={i < s.rank ? 'on' : ''} />)}</span>
        </li>
      ))}
    </ul>
  )
}
