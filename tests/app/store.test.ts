import { describe, expect, test } from 'vitest'
import { OWNER_KEY, openStore, SAVE_KEY, type SaveSlot } from '../../src/app/store'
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
