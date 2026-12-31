import { reduce, type Action } from '../core/game'
import { parseSave, serialize } from '../core/save'
import { newGame, type GameState } from '../core/state'

export const SAVE_KEY = 'guard-dog'
/** 되살릴 수 있는 기록 하나. 다른 기록으로 바꾸기 전의 것이거나, 깨지기 전의 것이다 */
export const RESCUE_KEY = 'guard-dog-before-import'
/** 마지막으로 게임을 열었을 때의 멀쩡한 기록 */
export const LAST_GOOD_KEY = 'guard-dog-last-good'
/** 마지막에 연 창의 번호. 두 창이 서로의 기록을 덮어쓰지 않게 한다. */
export const OWNER_KEY = 'guard-dog-owner'

/** localStorage에서 쓰는 만큼만 */
export interface SaveSlot {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

/** 게임 기록을 들고 있으면서 바뀔 때마다 알리고 저장한다. */
export class Store {
  /** 다른 창에서 게임을 열어서, 이 창은 더 저장하지 않는다 */
  replaced = false
  saveFailed = false
  private readonly listeners = new Set<() => void>()
  private saved: GameState | null = null

  constructor(public state: GameState, private readonly slot: SaveSlot | null, private readonly id: string) {}

  dispatch(action: Action): void {
    this.update((s) => reduce(s, action), action.type !== 'collect-idle')
  }

  /** saveNow가 false면 다음에 save를 부를 때 저장한다. */
  update(change: (s: GameState) => GameState, saveNow = true): void {
    const next = change(this.state)
    if (next === this.state) return
    this.state = next
    if (saveNow) this.save()
    this.notify()
  }

  save(): void {
    if (!this.slot || this.replaced || this.saved === this.state) return
    const text = serialize(this.state)
    try {
      if (this.checkOwner()) return
      this.slot.setItem(SAVE_KEY, text)
      this.saved = this.state
      this.saveFailed = false
    } catch {
      this.saveFailed = true
    }
  }

  /** 다른 기록으로 바꾼다. keep이면 지금 기록을 되살릴 수 있게 남긴다. 하나라도 저장하지 못하면 그대로 두고 false를 돌려준다. */
  restore(backup: GameState, keep = true): boolean {
    try {
      if (!this.slot || this.checkOwner() || (keep && !this.keepRescue(this.state))) return false
      this.slot.setItem(SAVE_KEY, serialize(backup))
    } catch {
      return false
    }
    this.state = this.saved = backup
    this.saveFailed = false
    this.notify()
    return true
  }

  /** 이 기록을 나중에 되살릴 수 있게 남긴다. 남기지 못하면 false */
  keepRescue(state: GameState): boolean {
    try {
      if (!this.slot || this.checkOwner()) return false
      this.slot.setItem(RESCUE_KEY, serialize(state))
      return true
    } catch {
      return false
    }
  }

  /** 되살릴 수 있는 기록. 없으면 null */
  get rescue(): GameState | null {
    try {
      const loaded = parseSave(this.slot?.getItem(RESCUE_KEY) ?? '', newGame(this.state.lastSeen, 1))
      return loaded.ok ? loaded.state : null
    } catch {
      return null
    }
  }

  /** 다른 창이 게임을 가져갔으면 true */
  checkOwner(): boolean {
    if (this.slot && !this.replaced && this.slot.getItem(OWNER_KEY) !== this.id) {
      this.replaced = true
      this.notify()
    }
    return this.replaced
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private notify(): void {
    for (const listener of this.listeners) listener()
  }
}

/** 있으면 좋은 사본이라, 남기지 못해도 게임을 연다. */
function keepCopy(slot: SaveSlot, key: string, raw: string | null): void {
  try {
    if (raw !== null) slot.setItem(key, raw)
  } catch { /* 저장 공간이 모자란다 */ }
}

export type Opened =
  /** isNew는 저장된 기록이 없어 처음부터 시작했는지 */
  | { store: Store; notice: 'broken' | 'no-storage' | null; isNew: boolean }
  | { store: null; notice: 'newer-version' }

export function openStore(slot: SaveSlot, { now, seed, id }: { now: number; seed: number; id: string }): Opened {
  const fresh = newGame(now, seed)
  try {
    const raw = slot.getItem(SAVE_KEY)
    const loaded = raw === null ? null : parseSave(raw, fresh)
    if (loaded && !loaded.ok && loaded.reason === 'newer-version') return { store: null, notice: 'newer-version' }
    // 깨진 기록도 나중에 살릴 수 있게 남겨 둔다. 남기지 못하면 덮어쓰지 않는다
    if (loaded && !loaded.ok) slot.setItem(`${SAVE_KEY}-broken-${now}`, raw!)
    if (loaded?.ok) keepCopy(slot, LAST_GOOD_KEY, raw)
    else if (loaded) keepCopy(slot, RESCUE_KEY, slot.getItem(LAST_GOOD_KEY))
    slot.setItem(OWNER_KEY, id)
    if (loaded?.ok) return { store: new Store(loaded.state, slot, id), notice: null, isNew: false }
    return { store: new Store(fresh, slot, id), notice: loaded ? 'broken' : null, isNew: true }
  } catch {
    return { store: new Store(fresh, null, id), notice: 'no-storage', isNew: true }
  }
}
