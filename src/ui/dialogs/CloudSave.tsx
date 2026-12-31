import { useState } from 'preact/hooks'
import type { CloudProblem, Remote } from '../../app/cloud'
import { formatCode } from '../../core/code'
import { Dialog } from '../Dialog'
import { ago } from '../format'
import { useGame } from '../game-context'
import { RecordLine } from '../RecordLine'

const PROBLEMS: Record<CloudProblem, string> = {
  offline: '지금은 서버에 저장하지 못하고 있어요. 이 기기에는 저장되고 있고, 다시 이어지면 저절로 올려요.',
  limited: '오늘 서버에 저장할 수 있는 횟수를 다 썼어요. 이 기기에는 저장되고 있고, 내일 다시 올려요.',
  'too-big': '기록이 너무 커서 서버에 저장하지 못했어요. 이 기기에는 저장되고 있어요. 같은 장비를 합치면 줄어들어요.',
  newer: '다른 기기에서 더 새로운 버전으로 저장했어요. 게임을 새로고침하면 이어서 저장돼요.',
  gone: '다른 기기에서 지웠거나 1년 넘게 저장하지 않아서 서버의 기록이 지워졌어요. 이 기기의 기록은 그대로예요.',
}
const NOT_MADE = {
  offline: '서버에 닿지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.',
  limited: '오늘 만들 수 있는 코드가 다 나갔어요. 내일 다시 해 주세요.',
  full: '서버에 남은 자리가 없어요. 지금은 백업 파일을 써 주세요.',
  'too-big': PROBLEMS['too-big'],
}
const NOT_FOUND = {
  wrong: '코드는 숫자와 영어 글자 12자리예요. 빠진 글자가 없는지 봐 주세요.',
  missing: '이 코드의 기록이 없어요. 잘못 적었거나 서버에서 지운 코드예요.',
  offline: '서버에 닿지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.',
  newer: '더 새로운 버전에서 저장한 기록이에요. 게임을 새로고침한 뒤 다시 해 주세요.',
}

/** 설정에서 여는 이어하기 화면 */
export function CloudSave() {
  const { cloud, at, show } = useGame()
  const { link, problem, conflict } = cloud!
  const [note, setNote] = useState('')
  const [working, setWorking] = useState(false)
  const [asking, setAsking] = useState(false)
  const [entering, setEntering] = useState(false)
  /** 답을 기다리는 동안 다시 누르지 못하게 한다 */
  const run = async (work: () => Promise<string>) => {
    setWorking(true)
    setNote(await work())
    setWorking(false)
  }
  const create = () => run(async () => {
    const made = await cloud!.create()
    return made === 'ok' ? '' : NOT_MADE[made]
  })
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(formatCode(link!.code))
      setNote('코드를 복사했어요.')
    } catch {
      setNote('복사하지 못했어요. 코드를 보고 적어 두세요.')
    }
  }
  const remove = () => run(async () => {
    const removed = await cloud!.remove()
    setAsking(false)
    return removed ? '서버의 기록을 지웠어요. 이 기기의 기록은 그대로예요.' : '지우지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'
  })

  return (
    <Dialog title="이어하기" onClose={() => show(null)}>
      {link ? (
        <>
          <div class="code-box">
            <output aria-label="이어하기 코드">{formatCode(link.code)}</output>
            <button class="gold" onClick={copy}>복사</button>
          </div>
          <p>다른 기기에서 이 코드를 넣으면 이어서 할 수 있어요. 코드를 가진 사람은 누구나 이 기록을 열 수 있으니 비밀번호처럼 다뤄 주세요.</p>
          <p><b>마지막 저장: {ago(at.now - link.savedAt)}</b></p>
          {conflict && <button class="main" onClick={() => show({ kind: 'conflict' })}>두 기록 중 고르기</button>}
        </>
      ) : (
        <>
          <p>코드를 만들면 그때부터 기록이 서버에도 저장돼요. 폰을 바꾸거나 컴퓨터에서 할 때 코드를 넣으면 이어져요.</p>
          <p>서버에는 게임 기록이 저장돼요. 미션을 한 날과 직접 지은 미션 이름도 들어 있어요. 이름, 이메일, 접속 주소는 저장하지 않아요. 언제든 여기서 지울 수 있어요.</p>
          <button class="main" disabled={working} onClick={create}>이어하기 코드 만들기</button>
        </>
      )}
      {problem && <p class="problem" role="alert">{PROBLEMS[problem]}</p>}
      {note && <p role="status"><b>{note}</b></p>}
      {asking ? (
        <div class="line backup">
          <p>지우면 이 코드로는 더 이어할 수 없어요. 이 기기의 기록은 남아요.</p>
          <div class="pair-buttons">
            <button onClick={() => setAsking(false)}>그만두기</button>
            <button class="gold" disabled={working} onClick={remove}>지우기</button>
          </div>
        </div>
      ) : (!link || entering) ? <CodeForm /> : (
        <div class="pair-buttons">
          <button onClick={() => setEntering(true)}>다른 코드 넣기</button>
          <button onClick={() => { setNote(''); setAsking(true) }}>서버에서 지우기</button>
        </div>
      )}
      <button onClick={() => show(null)}>닫기</button>
    </Dialog>
  )
}

function CodeForm() {
  const { cloud, show } = useGame()
  const [code, setCode] = useState('')
  const [problem, setProblem] = useState('')
  const [working, setWorking] = useState(false)
  const find = async (e: Event) => {
    e.preventDefault()
    setWorking(true)
    const found = await cloud!.find(code)
    setWorking(false)
    if (typeof found === 'string') setProblem(NOT_FOUND[found])
    else show({ kind: 'join', code, found })
  }
  return (
    <form onSubmit={find}>
      <label>
        받아 둔 코드
        <input
          value={code} onInput={(e) => setCode(e.currentTarget.value)} placeholder="멍멍-7K3Q-M9XR-2HTW"
          autocomplete="off" autocapitalize="characters" spellcheck={false}
        />
      </label>
      {problem && <p class="problem" role="alert">{problem}</p>}
      <button class="gold" disabled={working || !code.trim()}>코드로 이어하기</button>
    </form>
  )
}

/** 찾은 기록을 이 기기의 것과 나란히 보여 주고 확인받는다 */
export function Join({ code, found }: { code: string; found: Remote }) {
  const { cloud, state, at, show } = useGame()
  const [failed, setFailed] = useState(false)
  return (
    <Dialog title="이 기록으로 이어할까요?" onClose={() => show(null)}>
      <RecordLine name="서버의 기록" s={found.state} when={`${ago(at.now - found.savedAt)} 저장`} />
      <RecordLine name="이 기기의 기록" s={state} />
      {failed
        ? <p class="problem" role="alert">바꾸지 못했어요. 기기의 저장 공간을 확인해 주세요.</p>
        : <p>이어하면 이 기기에서도 서버의 기록으로 해요. 이 기기의 기록은 설정에서 다시 되살릴 수 있어요.</p>}
      <div class="pair-buttons">
        <button onClick={() => show(null)}>취소</button>
        <button class="gold" onClick={() => { if (!cloud!.join(code, found)) setFailed(true) }}>이어하기</button>
      </div>
    </Dialog>
  )
}

/** 두 기기에서 따로 진행했을 때 */
export function Conflict({ onLater }: { onLater(): void }) {
  const { cloud, state, at, show } = useGame()
  const [failed, setFailed] = useState(false)
  const theirs = cloud!.conflict
  if (!theirs) return null
  // 기다리지 않아도 된다. 고르지 않은 기록을 남겨 두었는지는 바로 알 수 있고, 서버에 올리는 것은 뒤에서 한다
  const keepMine = () => {
    cloud!.keepMine()
    if (cloud!.conflict) setFailed(true)
    else show(null)
  }
  return (
    <Dialog title="기록이 두 개예요">
      <p>다른 기기에서도 따로 진행했어요. 이어서 할 기록을 골라 주세요. 고르지 않은 기록은 설정에서 되살릴 수 있어요.</p>
      <RecordLine name="이 기기의 기록" s={state} when="지금" />
      <button class="gold" onClick={keepMine}>이 기기의 기록으로 하기</button>
      <RecordLine name="다른 기기의 기록" s={theirs.state} when={`${ago(at.now - theirs.savedAt)} 저장`} />
      <button class="gold" onClick={() => { if (!cloud!.takeTheirs()) setFailed(true) }}>다른 기기의 기록으로 하기</button>
      {failed && <p class="problem" role="alert">바꾸지 못했어요. 기기의 저장 공간을 확인해 주세요.</p>}
      <button class="text center" onClick={onLater}>나중에 고르기. 그동안 서버에는 저장하지 않아요</button>
    </Dialog>
  )
}

/** 이어하던 서버의 기록이 없어졌다고 알린다. 모르고 지나가면 아직 지켜지고 있다고 믿게 된다 */
export function CloudGone() {
  const { cloud } = useGame()
  return (
    <Dialog title="서버의 기록이 지워졌어요">
      <p>{PROBLEMS.gone} 이제 서버에는 저장되지 않아요. 설정의 '이어하기'에서 새 코드를 만들면 다시 저장돼요.</p>
      <button class="main" onClick={() => cloud!.seen()}>알겠어요</button>
    </Dialog>
  )
}

/** 5스테이지를 깬 뒤 한 번만 권한다 */
export function CloudOffer() {
  const { cloud, show } = useGame()
  return (
    <Dialog title="기록을 지켜 둘까요?" class="center">
      <p>지금은 이 기기에만 기록이 있어요. 이어하기를 켜면 폰을 바꾸거나 기록이 지워져도 코드로 이어서 할 수 있어요.</p>
      <p>설정에서 언제든 켜고 끌 수 있어요.</p>
      <div class="pair-buttons">
        <button onClick={() => cloud!.offered()}>나중에</button>
        <button class="gold" onClick={() => { cloud!.offered(); show({ kind: 'cloud' }) }}>알아보기</button>
      </div>
    </Dialog>
  )
}
