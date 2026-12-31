import { useEffect, useState } from 'preact/hooks'
import { Cloud } from '../app/cloud'
import { openStore, type Opened, type SaveSlot } from '../app/store'
import { CLOUD } from '../data/balance'
import { loadSprites, type SpriteBank } from '../view/sprites'
import { Game } from './Game'

/** 저장을 아예 막아 둔 브라우저에서는 localStorage를 부르는 것만으로도 오류가 난다. */
const slot: SaveSlot = {
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
}
const randomSeed = () => Math.floor(Math.random() * 2 ** 32)

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** 파일 하나로 된 게임에는 서버가 없고, 저장을 막은 브라우저에서는 이어도 남지 않는다. */
function openCloud(opened: Opened): Cloud | null {
  if (!opened.store || opened.notice === 'no-storage' || import.meta.env.MODE === 'single') return null
  const { store, isNew } = opened
  const cloud = new Cloud(store, slot, { fetch: (...args) => fetch(...args), now: Date.now })
  if (isNew) cloud.distrust()
  return cloud
}

export function App() {
  const [bank, setBank] = useState<SpriteBank | null>(null)
  const [failed, setFailed] = useState(false)
  const [opened, setOpened] = useState<(Opened & { cloud: Cloud | null }) | null>(null)
  useEffect(() => {
    // 캔버스 글자도 같은 글꼴로 나오도록 글꼴까지 기다린다. 글꼴이 늦어도 게임은 시작한다
    const font = Promise.race([document.fonts.load('20px Jua', '가나다0123'), wait(2500)])
    Promise.all([loadSprites(), font.catch(() => null)]).then(async ([sprites]) => {
      const game = openStore(slot, { now: Date.now(), seed: randomSeed(), id: `${Date.now()}-${randomSeed()}` })
      const cloud = openCloud(game)
      // 다른 기기가 앞서 갔으면 시작하기 전에 받아 온다. 서버가 늦으면 기다리지 않는다
      if (cloud?.link) await Promise.race([cloud.check(), wait(CLOUD.bootWaitMs)])
      setOpened({ ...game, cloud })
      setBank(sprites)
    }, () => setFailed(true))
  }, [])

  if (bank && opened?.store) return <Game bank={bank} store={opened.store} notice={opened.notice} cloud={opened.cloud} />
  return (
    <main class="phone splash">
      {failed ? (
        <Reload>그림을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</Reload>
      ) : opened ? (
        <Reload>새 버전에서 저장한 기록이에요. 기록이 상하지 않게 열지 않았어요. 새로고침해서 새 버전으로 열어 주세요.</Reload>
      ) : (
        <p>강아지를 깨우는 중</p>
      )}
    </main>
  )
}

export function Reload({ children, label = '새로고침' }: { children: string; label?: string }) {
  return (
    <>
      <p>{children}</p>
      <button onClick={() => location.reload()}>{label}</button>
    </>
  )
}
