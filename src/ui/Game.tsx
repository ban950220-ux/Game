import { useEffect, useMemo, useReducer, useRef, useState } from 'preact/hooks'
import { actionSound } from '../app/battleSounds'
import type { Cloud, Remote } from '../app/cloud'
import { currentMoment } from '../app/clock'
import { exposeForTests, seedSource } from '../app/params'
import { Session } from '../app/session'
import { Speaker } from '../app/sound'
import type { Store } from '../app/store'
import { keepScreenOn } from '../app/wakeLock'
import { pendingIdle } from '../core/game'
import { openWelcome } from '../core/gacha'
import { equippedItem } from '../core/items'
import { spriteUrl, type SpriteBank } from '../view/sprites'
import { Reload } from './App'
import { BattleArea } from './BattleArea'
import { CardPicker } from './CardPicker'
import { Dialog } from './Dialog'
import { CloudGone, CloudOffer, CloudSave, Conflict, Join } from './dialogs/CloudSave'
import { GiftBox } from './dialogs/GiftBox'
import { IdleGold } from './dialogs/IdleGold'
import { Greet } from './dialogs/Greet'
import { ImportBackup } from './dialogs/ImportBackup'
import { ConfirmRemove, MissionForm } from './dialogs/MissionForm'
import { Odds } from './dialogs/Odds'
import { Pulls } from './dialogs/Pulls'
import { Settings } from './dialogs/Settings'
import { Target } from './dialogs/Target'
import { Walk } from './dialogs/Walk'
import { GameContext, useGame, type Game as GameApi, type MenuId, type Modal } from './game-context'
import { Gacha } from './panels/Gacha'
import { Mission } from './panels/Mission'
import { Team } from './panels/Team'
import { Upgrade } from './panels/Upgrade'

/** 이보다 오래 비웠으면 쌓인 골드를 창으로 알린다 */
const AWAY_MS = 60_000
const SAVE_EVERY = 5

const PANELS = { upgrade: Upgrade, team: Team, mission: Mission, gacha: Gacha }

interface Props {
  bank: SpriteBank
  store: Store
  cloud: Cloud | null
  notice: 'broken' | 'no-storage' | null
}

export function Game({ bank, store, cloud, notice }: Props) {
  const session = useMemo(() => new Session(store, { moment: currentMoment, seed: seedSource() }), [store])
  const speaker = useMemo(() => new Speaker(), [])
  const [, refresh] = useReducer((n: number, _: void) => n + 1, 0)
  const [menu, setMenu] = useState<MenuId>('upgrade')
  const [wide, setWide] = useState(false)
  const [modal, setModal] = useState<Modal | null>(null)
  const [warning, setWarning] = useState(notice)
  const [away, setAway] = useState(false)
  const awayRef = useRef(false)
  /** 나중에 고르기로 미룬 다른 기기의 기록. 그 뒤에 또 갈라지면 다시 묻는다 */
  const [later, setLater] = useState<Remote | null>(null)

  useEffect(() => store.subscribe(refresh), [store])
  useEffect(() => cloud?.subscribe(refresh), [cloud])
  useEffect(() => { if (cloud) cloud.onReplaced = () => location.reload() }, [cloud])
  useEffect(() => speaker.listen(), [speaker])
  useEffect(() => exposeForTests(session, store), [session, store])

  useEffect(() => {
    let ticks = 0
    const tick = () => {
      if (document.hidden || awayRef.current || store.checkOwner()) return
      const at = currentMoment()
      if (at.now - store.state.lastSeen >= AWAY_MS && pendingIdle(store.state, at) >= 1) {
        awayRef.current = true
        setAway(true)
        return
      }
      store.dispatch({ type: 'collect-idle', at })
      if (++ticks % SAVE_EVERY === 0) store.save()
      cloud?.tick()
    }
    const onVisible = () => {
      if (document.hidden) onLeave()
      else {
        tick()
        cloud?.check()
      }
    }
    const onOtherWindow = () => { store.checkOwner() }
    const onLeave = () => {
      store.save()
      cloud?.push()
    }
    tick()
    const timer = setInterval(tick, 1000)
    document.addEventListener('visibilitychange', onVisible)
    addEventListener('storage', onOtherWindow)
    addEventListener('pagehide', onLeave)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
      removeEventListener('storage', onOtherWindow)
      removeEventListener('pagehide', onLeave)
    }
  }, [store, cloud])

  const { state } = store
  speaker.on = state.settings.sound && !store.replaced
  const awake = state.settings.keepAwake && !store.replaced
  useEffect(() => (awake ? keepScreenOn() : undefined), [awake])

  if (store.replaced) {
    return (
      <main class="phone splash">
        <Reload label="여기서 하기">다른 창에서 게임을 열었어요. 기록이 엉키지 않게 이 창은 멈췄어요.</Reload>
      </main>
    )
  }

  const openMenu = (id: MenuId) => {
    setMenu(id)
    setWide(false)
    if (id !== 'team') session.editTeam(false)
  }
  const game: GameApi = {
    store, state, session, cloud, refresh,
    at: currentMoment(),
    look: { gun: equippedItem(state, 'gun')?.kind ?? null, scarf: equippedItem(state, 'scarf')?.kind ?? null, pad: equippedItem(state, 'pad')?.kind ?? null },
    dispatch: (action) => {
      const before = store.state
      store.dispatch(action)
      const sound = actionSound(action.type)
      if (sound && store.state !== before) speaker.play(sound)
    },
    show: setModal,
    play: (sound) => speaker.play(sound),
  }
  const Panel = PANELS[menu]
  const choosing = session.battle.status === 'choosing' && session.phase === 'battle'
  const picker = choosing && <CardPicker key={session.battle.level} />

  const openParcel = () => {
    let pulls: Extract<Modal, { kind: 'pulls' }>['pulls'] = []
    store.update((s) => {
      const opened = openWelcome(s)
      pulls = opened.pulls
      return opened.state
    })
    speaker.play('open')
    setModal({ kind: 'pulls', pulls, title: '환영 택배' })
  }
  // 한 번에 하나만 띄운다. 열어 둔 창에서 하던 일이 사라지지 않게, 쉬는 동안 모은 골드는 그 창을 닫은 뒤에 알린다
  const dialog = warning ? (
    <Dialog title={warning === 'broken' ? '기록을 읽지 못했어요' : '저장할 수 없어요'}>
      <p>{warning === 'broken'
        ? '저장된 기록이 깨져 있어서 새로 시작했어요. 깨진 기록은 지우지 않고 이 기기에 남겨 두었어요.'
        : '이 브라우저가 저장을 막고 있어요. 지금 하는 게임은 창을 닫으면 사라져요. 비공개 창이라면 일반 창에서 열어 주세요.'}</p>
      {warning === 'broken' && store.rescue && (
        <button onClick={() => { setModal({ kind: 'import', backup: store.rescue!, rescue: true }); setWarning(null) }}>지난 기록 되살리기</button>
      )}
      <button class="main" onClick={() => setWarning(null)}>알겠어요</button>
    </Dialog>
  ) : modal ? (
    <ModalView modal={modal} />
  ) : cloud?.conflict && cloud.conflict !== later ? (
    <Conflict onLater={() => setLater(cloud.conflict)} />
  ) : cloud?.problem === 'gone' ? (
    <CloudGone />
  ) : away ? (
    <IdleGold onDone={() => { awayRef.current = false; setAway(false) }} />
  ) : !state.welcomed ? (
    <Dialog title="환영 택배가 왔어요" class="center">
      <img class="big" src={spriteUrl('parcel')} alt="" />
      <p>강아지를 도와줄 새 친구와 장비가 들어 있어요.</p>
      <button class="main" onClick={openParcel}>뜯어 보기</button>
    </Dialog>
  ) : state.walk === 'leaving' ? (
    <Walk />
  ) : state.greet.length > 0 ? (
    <Greet key={state.greet[0]} />
  ) : cloud?.shouldOffer && session.phase !== 'battle' ? (
    <CloudOffer />
  ) : null

  // 싸우다가 저절로 뜨는 장면이다. 전투를 멈추면 켜 두고 자리를 비운 동안 아무것도 하지 못한다
  const passing = dialog?.type === Walk || dialog?.type === Greet

  return (
    <GameContext.Provider value={game}>
      <main class={`phone ${wide ? 'wide' : ''}`}>
        <BattleArea
          bank={bank} wide={wide} menu={menu} paused={!!dialog && !passing}
          onToggle={() => setWide(!wide)} onMenu={openMenu}
        >
          {wide && picker && <div class="overlay">{picker}</div>}
        </BattleArea>
        {!wide && (
          <section class={`panel ${choosing ? 'choosing' : menu}`}>
            {choosing ? picker : <Panel />}
            {store.saveFailed && <p class="save-failed" role="alert">저장하지 못했어요. 기기의 저장 공간을 확인해 주세요.</p>}
          </section>
        )}
        {dialog}
      </main>
    </GameContext.Provider>
  )
}

function ModalView({ modal }: { modal: Modal }) {
  const { show } = useGame()
  switch (modal.kind) {
    case 'settings': return <Settings />
    case 'odds': return <Odds />
    case 'target': return <Target />
    case 'mission-form': return <MissionForm />
    case 'cloud': return <CloudSave />
    case 'conflict': return <Conflict onLater={() => show(null)} />
    case 'join': return <Join code={modal.code} found={modal.found} />
    case 'import': return <ImportBackup backup={modal.backup} rescue={modal.rescue} />
    case 'remove-mission': return <ConfirmRemove mission={modal.mission} />
    case 'gift': return <GiftBox gift={modal.gift} at={modal.at} />
    case 'pulls': return <Pulls key={modal.pulls} pulls={modal.pulls} title={modal.title} />
  }
}
