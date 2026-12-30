import { useEffect, useState } from 'preact/hooks'
import { openStore, type Opened, type SaveSlot } from '../app/store'
import { loadSprites, type SpriteBank } from '../view/sprites'
import { Game } from './Game'

/** 저장을 아예 막아 둔 브라우저에서는 localStorage를 부르는 것만으로도 오류가 난다. */
const slot: SaveSlot = {
  getItem: (key) => localStorage.getItem(key),
  setItem: (key, value) => localStorage.setItem(key, value),
}
const randomSeed = () => Math.floor(Math.random() * 2 ** 32)

export function App() {
  const [bank, setBank] = useState<SpriteBank | null>(null)
  const [failed, setFailed] = useState(false)
  const [opened, setOpened] = useState<Opened | null>(null)
  useEffect(() => {
    // 캔버스 글자도 같은 글꼴로 나오도록 글꼴까지 기다린다. 글꼴이 늦어도 게임은 시작한다
    const font = Promise.race([document.fonts.load('20px Jua', '가나다0123'), new Promise((r) => setTimeout(r, 2500))])
    Promise.all([loadSprites(), font.catch(() => null)]).then(([sprites]) => {
      setOpened(openStore(slot, { now: Date.now(), seed: randomSeed(), id: `${Date.now()}-${randomSeed()}` }))
      setBank(sprites)
    }, () => setFailed(true))
  }, [])

  if (bank && opened?.store) return <Game bank={bank} store={opened.store} notice={opened.notice} />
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
