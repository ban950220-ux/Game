import { parseSave, serialize, type LoadResult } from '../core/save'
import { newGame, type GameState } from '../core/state'

/** 기록을 파일로 내보낸다. 폰에서는 공유 창을 띄워 저장할 곳을 고르게 한다. */
export async function exportBackup(state: GameState, now: Date): Promise<void> {
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
  const file = new File([serialize(state)], `지켜멍-백업-${day}.json`, { type: 'application/json' })
  const phone = matchMedia('(pointer: coarse)').matches
  if (phone && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] })
    } catch (e) {
      // 공유 창을 닫은 것이면 그대로 끝낸다
      if (e instanceof DOMException && e.name === 'AbortError') return
    }
  }
  const url = URL.createObjectURL(file)
  Object.assign(document.createElement('a'), { href: url, download: file.name }).click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export const readBackup = async (file: File): Promise<LoadResult> => parseSave(await file.text(), newGame(Date.now(), 1))
