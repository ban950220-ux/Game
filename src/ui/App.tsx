import { useEffect, useState } from 'preact/hooks'
import { loadSprites, type SpriteBank } from '../view/sprites'
import { Game } from './Game'

export function App() {
  const [bank, setBank] = useState<SpriteBank | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    // 캔버스 글자도 같은 글꼴로 나오도록 글꼴까지 기다린다. 글꼴이 늦어도 게임은 시작한다
    const font = Promise.race([document.fonts.load('20px Jua', '가나다0123'), new Promise((r) => setTimeout(r, 2500))])
    Promise.all([loadSprites(), font.catch(() => null)]).then(([sprites]) => setBank(sprites), () => setFailed(true))
  }, [])

  if (bank) return <Game bank={bank} />
  return (
    <main class="phone splash">
      {failed ? (
        <>
          <p>그림을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.</p>
          <button onClick={() => location.reload()}>다시 불러오기</button>
        </>
      ) : (
        <p>강아지를 깨우는 중</p>
      )}
    </main>
  )
}
