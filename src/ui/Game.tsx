import { useEffect, useReducer, useRef, useState } from 'preact/hooks'
import { demoBattle } from '../app/demo'
import { createStepper, startLoop } from '../app/loop'
import { createBattle, step } from '../core/battle/battle'
import { autoPick, pickCard, rerollCards, xpNeeded } from '../core/battle/cards'
import type { Battle, CardStyle } from '../core/battle/types'
import { AUTO_PICK_AFTER, CARD, WAVE } from '../data/balance'
import { SKILLS } from '../data/companions'
import { BattleView, VIEW } from '../view/battleView'
import { spriteUrl, type SpriteBank } from '../view/sprites'
import { CardPicker } from './CardPicker'
import { ElementIcon } from './ElementIcon'
import { formatNumber } from './format'

const params = new URLSearchParams(location.search)
/** 검사할 때 쓰는 주소 값: ?seed=1 은 같은 판을 다시 하고, ?speed=20 은 빨리 감는다. */
const FIXED_SEED = params.has('seed') ? Number(params.get('seed')) || 0 : null
const FAST = Math.min(50, Math.max(1, Number(params.get('speed')) || 1))

const newBattle = () => createBattle(demoBattle(FIXED_SEED ?? Math.floor(Math.random() * 2 ** 32)))

const STYLES: [CardStyle, string][] = [['attack', '공격'], ['defense', '방어'], ['balanced', '균형']]

export function Game({ bank }: { bank: SpriteBank }) {
  const [battle, setBattle] = useState(newBattle)
  const [speed, setSpeed] = useState<1 | 2>(1)
  const [paused, setPaused] = useState(false)
  const [auto, setAuto] = useState(true)
  const [style, setStyle] = useState<CardStyle>('balanced')
  // 전투는 스스로 바뀌는 객체라서, 화면 글자는 따로 불러 다시 그린다
  const [, refresh] = useReducer((n: number, _: void) => n + 1, 0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const control = useRef({ speed, paused })
  control.current = { speed, paused }

  useEffect(() => {
    const el = canvas.current!
    const ctx = el.getContext('2d')!
    const view = new BattleView(bank)
    const stepper = createStepper()
    let shownAt = 0
    return startLoop((delta, now) => {
      const { speed, paused } = control.current
      const seconds = now / 1000
      const before = battle.status
      if (!paused && before === 'running') {
        const steps = stepper.advance(delta, speed, FAST)
        for (let i = 0; i < steps && battle.status === 'running'; i++) view.handle(battle, step(battle), seconds)
      }
      const width = Math.round(el.clientWidth * devicePixelRatio)
      if (el.width !== width) {
        el.width = width
        el.height = Math.round((width * VIEW.height) / VIEW.width)
      }
      const moving = !paused && battle.status === 'running'
      view.draw(ctx, battle, el.width / VIEW.width, seconds, moving ? stepper.fraction / 30 : 0)
      if (battle.status !== before || now - shownAt > 100) {
        shownAt = now
        refresh()
      }
    })
  }, [battle, bank])

  const { status, offers } = battle
  const choosing = status === 'choosing'
  const autoIndex = choosing && auto ? autoPick(offers, style) : null
  const autoSeconds = AUTO_PICK_AFTER / FAST
  const pick = (index: number) => {
    pickCard(battle, index)
    refresh()
  }

  useEffect(() => {
    if (autoIndex === null || paused) return
    const timer = setTimeout(() => pick(autoIndex), autoSeconds * 1000)
    return () => clearTimeout(timer)
  }, [offers, autoIndex, paused])

  const over = status === 'won' || status === 'lost'
  return (
    <main class="phone">
      <section class="battle" data-testid="battle" data-time={battle.time.toFixed(2)} data-status={status}>
        <canvas ref={canvas} aria-label="전투 화면" role="img" />
        <Hud battle={battle} speed={speed} paused={paused} onSpeed={() => setSpeed(speed === 1 ? 2 : 1)} onPause={() => setPaused(!paused)} />
        {paused && <button class="resume" onClick={() => setPaused(false)}>계속하기</button>}
      </section>
      <section class="panel">
        <div class="panel-body">
          {choosing ? (
            <CardPicker
              battle={battle} autoIndex={paused ? null : autoIndex} autoSeconds={autoSeconds} onPick={pick}
              onReroll={() => { rerollCards(battle); refresh() }}
            />
          ) : over ? (
            <Result battle={battle} onAgain={() => { setPaused(false); setBattle(newBattle()) }} />
          ) : (
            <Learned battle={battle} />
          )}
        </div>
        <div class="auto-row">
          <div>
            <strong>자동 선택</strong>
            {auto ? (
              <div class="styles" role="radiogroup" aria-label="자동 선택 성향">
                {STYLES.map(([id, name]) => (
                  <button key={id} role="radio" aria-checked={style === id} onClick={() => setStyle(id)}>{name}</button>
                ))}
              </div>
            ) : (
              <p>직접 고를 때까지 기다려요</p>
            )}
          </div>
          <button class="switch" role="switch" aria-checked={auto} aria-label="자동 선택" onClick={() => setAuto(!auto)}><i /></button>
        </div>
      </section>
    </main>
  )
}

function Hud({ battle: b, speed, paused, onSpeed, onPause }: {
  battle: Battle; speed: 1 | 2; paused: boolean; onSpeed(): void; onPause(): void
}) {
  const wave = Math.max(1, b.wave)
  return (
    <div class="hud">
      <div class="hud-top">
        <span class="chip">침실 1-{b.plan.stage}</span>
        <span class="chip" aria-label="이번 적의 속성">{b.plan.elements.map((e) => <ElementIcon key={e} element={e} />)}</span>
        <button class="hud-button" onClick={onPause}>{paused ? '계속' : '멈춤'}</button>
        <button class="hud-button" onClick={onSpeed} aria-label={`${speed}배속, 눌러서 바꾸기`}>{speed}배속</button>
      </div>
      <Meter class="wave" value={wave / WAVE.count} testId="wave">웨이브 {wave} / {WAVE.count}</Meter>
      <div class="hud-bottom">
        <Meter class="wall" value={b.wallHp / b.wallMaxHp} testId="wall">
          방어선 {formatNumber(Math.ceil(b.wallHp))}{b.shield >= 1 && ` + ${formatNumber(b.shield)}`}
        </Meter>
        <Meter class="xp" value={b.xp / xpNeeded(b.level)}>레벨 {b.level}</Meter>
      </div>
    </div>
  )
}

function Meter({ class: name, value, testId, children }: {
  class: string; value: number; testId?: string; children: preact.ComponentChildren
}) {
  return (
    <div class={`meter ${name}`} data-testid={testId}>
      <i style={{ transform: `scaleX(${Math.min(1, Math.max(0, value))})` }} />
      <span>{children}</span>
    </div>
  )
}

function Learned({ battle }: { battle: Battle }) {
  const dog = battle.units.find((u) => u.id === 'dog')
  return (
    <>
      <h2>이번 판 능력</h2>
      {battle.skills.length === 0 && !dog?.element ? (
        <p class="empty">적을 잡아 레벨이 오르면 능력을 고를 수 있어요</p>
      ) : (
        <ul class="learned">
          {dog?.element && (
            <li><img src={spriteUrl('dog-idle')} alt="" /><span>속성 탄환</span><ElementIcon element={dog.element} /></li>
          )}
          {battle.skills.map((s) => (
            <li key={s.id}>
              <img src={spriteUrl(s.owner === 'dog' ? 'dog-idle' : s.owner)} alt="" />
              <span>{SKILLS[s.id]!.name}</span>
              <span class="rank" role="img" aria-label={`${s.rank}단계`}>
                {Array.from({ length: CARD.maxRank }, (_, i) => <i key={i} class={i < s.rank ? 'on' : ''} />)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

function Result({ battle: b, onAgain }: { battle: Battle; onAgain(): void }) {
  const won = b.status === 'won'
  return (
    <div class={`result ${won ? 'won' : 'lost'}`} data-testid="result">
      <img src={spriteUrl(won ? 'dog-win' : 'dog-nap')} alt="" />
      <div>
        <h2>{won ? '집을 지켰어요!' : '졸려서 한숨 잘게요'}</h2>
        <p>{won
          ? `방어선 체력 ${Math.ceil((b.wallHp / b.wallMaxHp) * 100)}%를 남기고 이겼어요`
          : `${b.wave}웨이브까지 버텼어요`}</p>
      </div>
      <button onClick={onAgain}>한 판 더</button>
    </div>
  )
}
