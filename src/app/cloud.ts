import { makeCode, readCode } from '../core/code'
import { parseSave, serialize } from '../core/save'
import { newGame, type GameState } from '../core/state'
import { CLOUD } from '../data/balance'
import { SAVE_KEY, type SaveSlot, type Store } from './store'

export const CLOUD_KEY = 'guard-dog-cloud'
export const OFFERED_KEY = 'guard-dog-cloud-offered'
/** 브라우저는 창이 닫힌 뒤에도 보내 주는 요청을 64KB까지만 받는다 */
const KEEPALIVE_BYTES = 60_000

/** 이 기기가 서버의 어느 기록과 이어져 있는지. 게임 기록과 따로 저장한다 */
export interface Link {
  code: string
  /** 마지막으로 맞춘 서버 기록의 번호 */
  rev: number
  /** 마지막으로 저장한 시각 */
  savedAt: number
  /** 마지막으로 맞췄을 때의 진행(progressMark) */
  synced: string
  /** 마지막으로 맞춘 뒤 보냈지만 답을 못 받은 진행들. 서버에 이 가운데 하나가 있으면 내가 보낸 것이다 */
  tried: string[]
  /** 서버의 기록이 아직 옛 버전의 모양이다. 새로 진행한 것이 없는데 새 모양으로 덮어쓰면, 옛 버전으로 더 진행한 기기가 갈라졌다고 본다 */
  old?: boolean
}

export interface Remote {
  state: GameState
  rev: number
  savedAt: number
  /** 옛 버전이 저장한 기록이다 */
  old: boolean
}

export type CloudProblem = 'offline' | 'limited' | 'too-big' | 'newer' | 'gone'

interface Tools {
  fetch: typeof fetch
  now(): number
}

/**
 * 이어하기. 켠 사람의 기록만 서버에 사본을 둔다. 기기 저장은 이것과 상관없이 돌아가서, 서버가 멈춰도 게임은 계속된다.
 * 이 기기와 다른 기기가 따로 진행했으면 저절로 고르지 않고 conflict에 담아 둔다.
 */
export class Cloud {
  link: Link | null
  problem: CloudProblem | null = null
  conflict: Remote | null = null
  /** 서버의 기록으로 바뀌었을 때. 게임이 열려 있으면 새로 고친다 */
  onReplaced: () => void = () => {}

  private busy = false
  /** 저장하는 도중에 돌아왔다. 그 저장이 실패하면 바로 서버를 본다 */
  private checkNext = false
  private lastTry: number
  /** 마지막으로 보낸 상태 */
  private sent: GameState | null = null
  /** 만들다가 답을 못 받은 코드. 다시 누르면 같은 코드로 해서 기록이 두 개가 되지 않게 한다 */
  private pending: string | null = null
  private wasOffered: boolean
  private readonly listeners = new Set<() => void>()

  constructor(private readonly store: Store, private readonly slot: SaveSlot, private readonly tools: Tools) {
    this.link = readLink(this.get(CLOUD_KEY))
    this.wasOffered = this.get(OFFERED_KEY) !== null
    this.lastTry = tools.now()
    this.carryOver()
  }

  /**
   * 새 버전이 기록에 항목을 더하면 진행을 견주는 값도 달라진다. 저장된 옛 기록의 값과 같았으면 지금 기록의 값으로 바꿔 적는다.
   * 그러지 않으면 새 버전으로 연 것만으로 따로 진행했다고 본다.
   */
  private carryOver(): void {
    try {
      const saved = JSON.parse(this.get(SAVE_KEY)!) as GameState
      if (!this.link || saved.version === this.store.state.version) return
      const before = progressMark(saved)
      const now = (mark: string) => (mark === before ? progressMark(this.store.state) : mark)
      this.setLink({ ...this.link, synced: now(this.link.synced), tried: this.link.tried.map(now), old: true })
    } catch { /* 기록이 없거나 깨졌다. 따로 다룬다 */ }
  }

  /** 새 코드를 만들고 지금 기록을 올린다. */
  async create(): Promise<'ok' | 'offline' | 'limited' | 'too-big' | 'full'> {
    const code = (this.pending ??= makeCode((n) => crypto.getRandomValues(new Uint8Array(n))))
    const { state } = this.store
    const res = await this.request('POST', '/api/saves', code, state)
    if (res?.status === 429) return 'limited'
    if (res?.status === 413) return 'too-big'
    if (res?.status === 507) return 'full'
    if (res?.status !== 201 && res?.status !== 409) return 'offline'
    // 409는 답을 못 받은 지난번에 이미 만들어졌다는 뜻이다
    const theirs = res.status === 409 ? this.read(res.data) : null
    const synced = theirs && typeof theirs !== 'string' ? progressMark(theirs.state) : res.status === 201 ? progressMark(state) : ''
    this.pending = null
    this.problem = null
    if (res.status === 201) this.sent = state
    this.setLink({ code, rev: res.data.rev, savedAt: this.tools.now(), synced, tried: [] })
    return 'ok'
  }

  /** 코드로 서버의 기록을 찾아본다. 아직 아무것도 바꾸지 않는다. */
  async find(text: string): Promise<Remote | 'wrong' | 'missing' | 'offline' | 'newer'> {
    const code = readCode(text)
    if (!code) return 'wrong'
    const res = await this.request('GET', '/api/save', code)
    if (res?.status === 404) return 'missing'
    if (res?.status !== 200) return 'offline'
    const found = this.read(res.data)
    return found === 'broken' ? 'missing' : found
  }

  /** 찾은 기록으로 이어 한다. 하던 기록은 되살릴 수 있게 남긴다. 저장하지 못하면 아무것도 바꾸지 않고 false */
  join(text: string, found: Remote): boolean {
    return this.adopt(readCode(text)!, found, true)
  }

  /** 1초마다 부른다. 진행이 있으면 2분에 한 번까지 저장한다. */
  async tick(): Promise<void> {
    const { link, store } = this
    if (!link || this.tools.now() - this.lastTry < CLOUD.everyMs) return
    if (store.state === this.sent || progressMark(store.state) === link.synced) return
    await this.push()
  }

  /** 지금 저장한다. 화면을 숨길 때 부른다. */
  async push(): Promise<void> {
    const { link, store } = this
    if (!link || this.busy || this.conflict || this.problem === 'newer' || store.replaced || store.state === this.sent) return
    const { state } = store
    const mark = progressMark(state)
    if (link.old && mark === link.synced) return
    this.busy = true
    this.lastTry = this.tools.now()
    this.setLink({ ...link, tried: [...link.tried.filter((t) => t !== mark), mark].slice(-CLOUD.rememberTries) })
    const res = await this.request('PUT', '/api/save', link.code, state, link.rev)
    this.busy = false
    // 기다리는 동안 끄거나 다른 코드로 바꿨으면 지난 답이다
    if (this.link?.code !== link.code) return
    if (res?.status === 200) {
      this.sent = state
      this.problem = null
      this.setLink({ ...link, rev: res.data.rev, savedAt: this.tools.now(), synced: mark, tried: [], old: false })
    } else this.answered(res)
    const { checkNext } = this
    this.checkNext = false
    if (checkNext && !res) await this.check()
  }

  /** 다른 기기가 앞서 갔는지 본다. 게임을 켤 때와 화면으로 돌아왔을 때 부른다. */
  async check(): Promise<void> {
    const { link } = this
    if (!link || this.conflict || this.store.replaced) return
    if (this.busy) {
      this.checkNext = true
      return
    }
    this.busy = true
    const res = await this.request('GET', '/api/save', link.code)
    this.busy = false
    if (this.link?.code !== link.code) return
    if (res?.status === 200 && res.data.rev === link.rev) {
      this.problem = null
      this.notify()
    } else this.answered(res)
  }

  /** 두 기록 가운데 이 기기의 것을 고른다. 서버의 것은 되살릴 수 있게 남긴다. 남기지 못하면 아무것도 바꾸지 않고 false */
  async keepMine(): Promise<boolean> {
    if (!this.link || !this.conflict || !this.store.keepRescue(this.conflict.state)) return false
    this.setLink({ ...this.link, rev: this.conflict.rev, synced: progressMark(this.conflict.state), tried: [] })
    this.conflict = this.sent = null
    await this.push()
    return true
  }

  /** 두 기록 가운데 서버의 것을 고른다. 이 기기의 것은 되살릴 수 있게 남긴다. */
  takeTheirs(): boolean {
    return !!this.link && !!this.conflict && this.adopt(this.link.code, this.conflict, true)
  }

  /** 서버의 기록을 지운다. 기기의 기록은 그대로다. */
  async remove(): Promise<boolean> {
    if (!this.link) return true
    const res = await this.request('DELETE', '/api/save', this.link.code)
    if (res?.status !== 204 && res?.status !== 404) return false
    this.problem = this.conflict = null
    this.setLink(null)
    return true
  }

  /** 기기의 기록이 깨져 새로 시작했다. 그것으로 서버를 덮어쓰지 않고 고르게 한다. */
  distrust(): void {
    if (this.link) this.setLink({ ...this.link, rev: -1, synced: '', tried: [] })
  }

  /** 알린 문제를 사용자가 보았다. */
  seen(): void {
    this.problem = null
    this.notify()
  }

  /** 켜 보라고 권할 때가 됐는지. 한 번만 권한다 */
  get shouldOffer(): boolean {
    return !this.link && !this.wasOffered && this.store.state.bestStage >= CLOUD.offerStage
  }

  offered(): void {
    this.wasOffered = true
    this.set(OFFERED_KEY, '1')
    this.notify()
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /** 저장이나 확인이 뜻대로 되지 않았을 때 */
  private answered(res: Answer | null): void {
    if (res?.status === 404) {
      this.problem = 'gone'
      return this.setLink(null)
    }
    if (res?.status === 200 || res?.status === 409) return this.settle(res.data)
    this.problem = res?.status === 429 ? 'limited' : res?.status === 413 ? 'too-big' : 'offline'
    this.notify()
  }

  /** 서버의 기록이 내가 아는 것과 다르다. */
  private settle(data: Answer['data']): void {
    const link = this.link!
    const theirs = this.read(data)
    if (theirs === 'newer') {
      this.problem = 'newer'
      return this.notify()
    }
    const mark = theirs === 'broken' ? null : progressMark(theirs.state)
    const mine = progressMark(this.store.state)
    const known = [link.synced, ...link.tried]
    // 옛 버전일 때 적어 둔 값은 서버에 있는 모양 그대로 견주어야 맞는다
    if (theirs === 'broken' || known.includes(mark!) || known.includes(rawMark(data.save)!) || mark === mine) {
      // 서버가 깨졌거나, 답을 못 받았을 뿐 내가 보낸 것이다. 번호만 맞추고 다음 차례에 덮어쓴다
      this.problem = null
      this.lastTry = 0
      return this.setLink({ ...link, rev: data.rev, synced: mark ?? '', tried: [], old: theirs !== 'broken' && theirs.old })
    }
    // 늘 하던 대로 받아 온 것은 되살릴 기록을 밀어내지 않는다. 뒤처진 기록이면 다른 기기에서 잘못 골랐을 수 있어 남긴다
    const behind = theirs.state.bestStage < this.store.state.bestStage
    if (mine === link.synced && this.adopt(link.code, theirs, behind)) return
    this.conflict = theirs
    this.notify()
  }

  private adopt(code: string, { state, rev, old }: Remote, keep: boolean): boolean {
    if (!this.store.restore(state, keep)) return false
    this.conflict = this.problem = null
    this.sent = state
    this.setLink({ code, rev, savedAt: this.tools.now(), synced: progressMark(state), tried: [], old })
    this.onReplaced()
    return true
  }

  private read({ save, rev, savedAt }: Answer['data']): Remote | 'broken' | 'newer' {
    const loaded = parseSave(JSON.stringify(save), newGame(this.tools.now(), 1))
    if (loaded.ok) return { state: loaded.state, rev, savedAt, old: (save as GameState).version < loaded.state.version }
    return loaded.reason === 'newer-version' ? 'newer' : 'broken'
  }

  /** 서버에 닿지 못했거나 이 게임의 서버가 한 답이 아니면 null */
  private async request(method: string, path: string, code: string, state?: GameState, rev?: number): Promise<Answer | null> {
    try {
      const body = state && serialize(state)
      const res = await this.tools.fetch(path, {
        method, body,
        headers: { Authorization: `Bearer ${code}`, ...(rev !== undefined && { 'If-Match': String(rev) }) },
        keepalive: !!body && new TextEncoder().encode(body).length < KEEPALIVE_BYTES,
        signal: AbortSignal.timeout(CLOUD.timeoutMs),
      })
      const data = [200, 201, 404, 409].includes(res.status) ? await res.json() : {}
      if (res.status === 404 && data.missing !== true) return null
      if ([200, 201, 409].includes(res.status) && typeof data.rev !== 'number') return null
      return { status: res.status, data }
    } catch {
      return null
    }
  }

  private setLink(link: Link | null): void {
    this.link = link
    this.set(CLOUD_KEY, link ? JSON.stringify(link) : '')
    this.notify()
  }

  private get(key: string): string | null {
    try {
      return this.slot.getItem(key)
    } catch {
      return null
    }
  }

  /** 저장하지 못해도 이 창이 열려 있는 동안은 이어진다. */
  private set(key: string, value: string): void {
    try {
      this.slot.setItem(key, value)
    } catch { /* 저장을 막은 브라우저 */ }
  }

  private notify(): void {
    for (const listener of this.listeners) listener()
  }
}

interface Answer {
  status: number
  data: { rev: number; savedAt: number; save: unknown }
}

function readLink(raw: string | null): Link | null {
  try {
    const link = JSON.parse(raw!) as Link | null
    return link && readCode(link.code) && Number.isInteger(link.rev) ? link : null
  } catch {
    return null
  }
}

/** 새 버전의 항목을 채우지 않고 저장된 모양 그대로 견주는 값 */
function rawMark(save: unknown): string | null {
  try {
    return progressMark(save as GameState)
  } catch {
    return null
  }
}

/**
 * 진행을 견주는 값. 가만히 두어도 바뀌는 방치 골드와 시각, 자동 편성이 짠 팀, 기기마다 다를 수 있는 설정,
 * 한 번 보면 되는 장면은 빼고 본다. 뺀 것을 도로 넣거나 더 빼면 옛 버전이 남긴 값과 달라진다(carryOver).
 */
export function progressMark({ gold: _, lastSeen: __, walk: ___, greet: ____, settings, team, ...rest }: GameState): string {
  const text = JSON.stringify(settings.autoTeam ? rest : { ...rest, team }, (_key, v: unknown) =>
    typeof v === 'object' && v !== null && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v)
  // 53비트 해시(cyrb53). 우연히 같을 일이 없으면 되고, 숨기려는 값이 아니다
  let a = 0xdeadbeef, b = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i)
    a = Math.imul(a ^ c, 2654435761)
    b = Math.imul(b ^ c, 1597334677)
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}
