import { reduce, type Action } from '../core/game'
import { parseSave, serialize } from '../core/save'
import { newGame, type GameState } from '../core/state'

export const SAVE_KEY = 'guard-dog'
/** 백업을 불러오기 전의 기록. 잘못 불러왔을 때를 위해 하나만 남긴다 */
export const BEFORE_IMPORT_KEY = 'guard-dog-before-import'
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

  /** 백업으로 바꾼다. 하나라도 저장하지 못하면 지금 기록을 그대로 두고 false를 돌려준다. */
  restore(backup: GameState): boolean {
    try {
      if (!this.slot || this.checkOwner()) return false
      this.slot.setItem(BEFORE_IMPORT_KEY, serialize(this.state))
      this.slot.setItem(SAVE_KEY, serialize(backup))
    } catch {
      return false
    }
    this.state = this.saved = backup
    this.saveFailed = false
    this.notify()
    return true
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

export type Opened =
  | { store: Store; notice: 'broken' | 'no-storage' | null }
  | { store: null; notice: 'newer-version' }

export function openStore(slot: SaveSlot, { now, seed, id }: { now: number; seed: number; id: string }): Opened {
  const fresh = newGame(now, seed)
  try {
    const raw = slot.getItem(SAVE_KEY)
    const loaded = raw === null ? null : parseSave(raw, fresh)
    if (loaded && !loaded.ok && loaded.reason === 'newer-version') return { store: null, notice: 'newer-version' }
    // 깨진 기록도 나중에 살릴 수 있게 남겨 둔다. 남기지 못하면 덮어쓰지 않는다
    if (loaded && !loaded.ok) slot.setItem(`${SAVE_KEY}-broken-${now}`, raw!)
    slot.setItem(OWNER_KEY, id)
    if (loaded?.ok) return { store: new Store(loaded.state, slot, id), notice: null }
    return { store: new Store(fresh, slot, id), notice: loaded ? 'broken' : null }
  } catch {
    return { store: new Store(fresh, null, id), notice: 'no-storage' }
  }
}
