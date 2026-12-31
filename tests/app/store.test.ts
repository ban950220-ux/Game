import { describe, expect, test } from 'vitest'
import { LAST_GOOD_KEY, RESCUE_KEY, OWNER_KEY, openStore, SAVE_KEY, type SaveSlot } from '../../src/app/store'
import { serialize } from '../../src/core/save'
import { newGame } from '../../src/core/state'

function memory(init: Record<string, string> = {}): SaveSlot & { data: Record<string, string> } {
  const data = { ...init }
  return { data, getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v } }
}
const open = (slot: SaveSlot, id = 'a') => openStore(slot, { now: 5000, seed: 1, id })
const saved = (slot: { data: Record<string, string> }) => JSON.parse(slot.data[SAVE_KEY]!)

describe('불러오기', () => {
  test('저장이 없으면 새 게임이고, 저장이 있으면 이어서 한다', () => {
    expect(open(memory()).store!.state).toEqual(newGame(5000, 1))
    const old = { ...newGame(0, 9), gold: 777 }
    const { store, notice } = open(memory({ [SAVE_KEY]: serialize(old) }))
    expect(store!.state).toEqual(old)
    expect(notice).toBeNull()
  })

  test('깨진 저장은 지우지 않고 다른 이름으로 남겨 둔 뒤 새로 시작한다', () => {
    const slot = memory({ [SAVE_KEY]: '{oops' })
    const { store, notice } = open(slot)
    expect(notice).toBe('broken')
    expect(store!.state).toEqual(newGame(5000, 1))
    expect(slot.data['guard-dog-broken-5000']).toBe('{oops')
  })

  test('더 새로운 버전의 저장은 건드리지 않는다', () => {
    const raw = JSON.stringify({ ...newGame(0, 1), version: 99 })
    const slot = memory({ [SAVE_KEY]: raw })
    expect(open(slot)).toEqual({ store: null, notice: 'newer-version' })
    expect(slot.data).toEqual({ [SAVE_KEY]: raw })
  })

  test('저장할 수 없는 브라우저에서도 게임은 된다', () => {
    const blocked: SaveSlot = {
      getItem() { throw new Error('막힘') }, setItem() { throw new Error('막힘') },
    }
    const { store, notice } = open(blocked)
    expect(notice).toBe('no-storage')
    store!.dispatch({ type: 'set', settings: { speed: 2 } })
    expect(store!.state.settings.speed).toBe(2)
  })

  test('깨진 저장을 따로 남기지 못하면 덮어쓰지 않는다', () => {
    const slot = memory({ [SAVE_KEY]: '{oops' })
    const full: SaveSlot = { getItem: slot.getItem, setItem() { throw new Error('가득 참') } }
    const { store, notice } = open(full)
    expect(notice).toBe('no-storage')
    store!.save()
    expect(slot.data[SAVE_KEY]).toBe('{oops')
  })
})

describe('저장', () => {
  test('직접 한 일은 바로 저장하고, 1초마다 쌓이는 방치 골드는 save를 부를 때 저장한다', () => {
    const slot = memory()
    const { store } = open(slot)
    store!.dispatch({ type: 'set', settings: { speed: 2 } })
    expect(saved(slot).settings.speed).toBe(2)
    store!.dispatch({ type: 'collect-idle', at: { now: 9000, tz: 0 } })
    expect(saved(slot).lastSeen).toBe(5000)
    store!.save()
    expect(saved(slot).lastSeen).toBe(9000)
  })

  test('바뀌면 알려 주고, 바뀌지 않으면 알리지 않는다', () => {
    const { store } = open(memory())
    let calls = 0
    const stop = store!.subscribe(() => calls++)
    store!.dispatch({ type: 'upgrade', target: { kind: 'dog', stat: 'attack' } })
    expect(calls).toBe(0)
    store!.dispatch({ type: 'set', settings: { speed: 2 } })
    expect(calls).toBe(1)
    stop()
    store!.dispatch({ type: 'set', settings: { speed: 1 } })
    expect(calls).toBe(1)
  })

  test('다른 창에서 열면 먼저 연 창은 더 저장하지 않는다', () => {
    const slot = memory()
    const first = open(slot, 'a').store!
    const second = open(slot, 'b').store!
    expect(slot.data[OWNER_KEY]).toBe('b')
    second.dispatch({ type: 'set', settings: { speed: 2 } })
    expect(first.replaced).toBe(false)
    first.dispatch({ type: 'set', settings: { sound: false } })
    expect(first.replaced).toBe(true)
    expect(saved(slot).settings).toMatchObject({ speed: 2, sound: true })
  })

  test('저장하다 실패하면 알리고 게임은 계속된다', () => {
    const slot = memory()
    const { store } = open(slot)
    slot.setItem = () => { throw new Error('가득 참') }
    store!.dispatch({ type: 'set', settings: { speed: 2 } })
    expect(store!.saveFailed).toBe(true)
    expect(store!.state.settings.speed).toBe(2)
  })
})

describe('백업 불러오기', () => {
  const backup = { ...newGame(0, 9), bestStage: 1 }
  const playing = () => memory({ [SAVE_KEY]: serialize({ ...newGame(0, 1), bestStage: 6 }) })

  test('백업으로 바꾸고, 바꾸기 전 기록을 따로 남긴다', () => {
    const slot = playing()
    const { store } = open(slot)
    expect(store!.restore(backup)).toBe(true)
    expect(store!.state).toEqual(backup)
    expect(saved(slot).bestStage).toBe(1)
    expect(JSON.parse(slot.data[RESCUE_KEY]!).bestStage).toBe(6)
  })

  test.each([['따로 남길 때', RESCUE_KEY], ['백업을 쓸 때', SAVE_KEY]])('%s 저장이 실패하면 지금 기록으로 계속한다', (_, full) => {
    const slot = playing()
    const { store } = open(slot)
    const { setItem } = slot
    slot.setItem = (k, v) => { if (k === full) throw new Error('가득 참'); setItem(k, v) }
    expect(store!.restore(backup)).toBe(false)
    expect(store!.state.bestStage).toBe(6)
    slot.setItem = setItem
    store!.dispatch({ type: 'set', settings: { speed: 2 } })
    expect(saved(slot).bestStage).toBe(6)
  })

  test('저장할 수 없는 브라우저나 다른 창에 넘긴 게임에서는 바꾸지 않는다', () => {
    const blocked = open({ getItem() { throw new Error('막힘') }, setItem() { throw new Error('막힘') } }).store!
    expect(blocked.restore(backup)).toBe(false)
    const slot = playing()
    const first = open(slot, 'a').store!
    open(slot, 'b')
    expect(first.restore(backup)).toBe(false)
    expect(saved(slot).bestStage).toBe(6)
  })
})

describe('기록 되살리기', () => {
  test('기록이 깨지면 지난번에 열었을 때의 기록을 되살릴 수 있다', () => {
    const slot = memory({ [SAVE_KEY]: serialize({ ...newGame(0, 1), bestStage: 6 }) })
    expect(open(slot).store!.rescue).toBeNull()
    slot.data[SAVE_KEY] = '{oops'
    const { store, notice } = open(slot)
    expect(notice).toBe('broken')
    expect(store!.rescue!.bestStage).toBe(6)
    // 새로 시작해서 하다가 다시 열어도 남아 있다
    store!.dispatch({ type: 'set', settings: { speed: 2 } })
    const later = open(slot).store!
    expect(later.rescue!.bestStage).toBe(6)
    expect(later.restore(later.rescue!)).toBe(true)
    expect(saved(slot).bestStage).toBe(6)
    // 되살리기 전의 기록으로 다시 돌아갈 수도 있다
    expect(later.rescue!.bestStage).toBe(0)
  })

  test('되살릴 기록까지 깨져 있으면 없는 것으로 본다', () => {
    const slot = memory({ [RESCUE_KEY]: '{oops' })
    expect(open(slot).store!.rescue).toBeNull()
  })

  test('사본을 남길 자리가 없어도 게임은 저장되면서 열린다', () => {
    const slot = memory({ [SAVE_KEY]: serialize({ ...newGame(0, 1), bestStage: 6 }) })
    const { setItem } = slot
    slot.setItem = (k, v) => { if (k === LAST_GOOD_KEY) throw new Error('가득 참'); setItem(k, v) }
    const { store, notice } = open(slot)
    expect(notice).toBeNull()
    store!.dispatch({ type: 'set', settings: { speed: 2 } })
    expect(saved(slot).settings.speed).toBe(2)
  })
})
