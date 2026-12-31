import { beforeEach, describe, expect, test } from 'vitest'
import { saves } from '../../hosting/saves'
import { Cloud, CLOUD_KEY, progressMark } from '../../src/app/cloud'
import { openStore, RESCUE_KEY, type SaveSlot } from '../../src/app/store'
import { makeCode, readCode } from '../../src/core/code'
import { newCompanion, newGame, type GameState } from '../../src/core/state'
import { CLOUD } from '../../src/data/balance'
import { memoryDb } from '../hosting/memoryDb'

const MINUTE = 60_000
let now: number
let db: ReturnType<typeof memoryDb>
/** 서버까지의 길. 끊거나, 답만 잃어버리게 할 수 있다 */
let net: { down: boolean; loseAnswer: boolean | 'once'; log: string[] }
beforeEach(() => {
  now = Date.parse('2027-01-02T12:00:00Z')
  db = memoryDb()
  net = { down: false, loseAnswer: false, log: [] }
})

const send: typeof fetch = async (path, init) => {
  net.log.push(`${init?.method ?? 'GET'} ${path}`)
  if (net.down) throw new TypeError('끊김')
  const res = await saves(new Request(new URL(String(path), 'https://game.example'), init), db, now)
  if (net.loseAnswer) {
    if (net.loseAnswer === 'once') net.loseAnswer = false
    throw new TypeError('답이 오지 않음')
  }
  return res
}

/** 기기 하나. open을 부르면 게임을 껐다 켠 것과 같다 */
function device(init: Partial<GameState> = {}) {
  const data: Record<string, string> = { 'guard-dog': JSON.stringify({ ...newGame(now, 1), ...init }) }
  const slot: SaveSlot = { getItem: (k) => data[k] ?? null, setItem: (k, v) => { if (game.full) throw new Error('자리가 없다'); data[k] = v } }
  let game = { full: false }
  const open = () => {
    const { store } = openStore(slot, { now, seed: 1, id: String(Math.random()) })
    const cloud = new Cloud(store!, slot, { fetch: send, now: () => now })
    const opened = {
      full: false, store: store!, cloud, data, reloads: 0, open,
      play: (over: Partial<GameState>) => store!.update((s) => ({ ...s, ...over })),
      wait: async (ms: number) => { now += ms; await cloud.tick() },
    }
    cloud.onReplaced = () => { opened.reloads++ }
    game = opened
    return opened
  }
  return open()
}
const link = async (game: ReturnType<typeof device>) => {
  expect(await game.cloud.create()).toBe('ok')
  return game.cloud.link!.code
}
/** 다른 기기에서 코드로 이어한다 */
async function joined(code: string, init: Partial<GameState> = {}) {
  const other = device(init)
  const found = await other.cloud.find(code)
  if (typeof found === 'string') throw new Error(found)
  expect(other.cloud.join(code, found)).toBe(true)
  return other
}
const onServer = () => JSON.parse((db.raw.prepare('SELECT body FROM saves').get() as { body: string }).body) as GameState

describe('켜기', () => {
  test('켜지 않으면 서버에 아무것도 묻거나 보내지 않는다', async () => {
    const a = device()
    a.play({ bestStage: 9 })
    await a.cloud.check()
    await a.wait(10 * MINUTE)
    await a.cloud.push()
    expect(net.log).toEqual([])
    expect(a.data[CLOUD_KEY]).toBeUndefined()
  })

  test('코드를 만들면 바로 저장되고, 다시 켜도 이어져 있다', async () => {
    const a = device({ bestStage: 6 })
    const code = await link(a)
    expect(readCode(code)).toBe(code)
    expect(onServer().bestStage).toBe(6)
    expect(a.cloud.link!.savedAt).toBe(now)
    expect(a.open().cloud.link).toEqual(a.cloud.link)
  })

  test('답을 못 받아 다시 눌러도 기록이 두 개가 되지 않는다', async () => {
    const a = device()
    net.loseAnswer = true
    expect(await a.cloud.create()).toBe('offline')
    expect(a.cloud.link).toBeNull()
    net.loseAnswer = false
    await link(a)
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM saves').get()).toEqual({ n: 1 })
    a.play({ bestStage: 2 })
    await a.wait(CLOUD.everyMs)
    expect(onServer().bestStage).toBe(2)
  })
})

describe('저절로 저장', () => {
  test('2분에 한 번까지 저장한다. 바뀐 것이 없으면 보내지 않는다', async () => {
    const a = device()
    await link(a)
    net.log.length = 0
    a.play({ bestStage: 1 })
    await a.wait(CLOUD.everyMs - 1000)
    expect(net.log).toEqual([])
    await a.wait(1000)
    expect(net.log).toEqual(['PUT /api/save'])
    await a.wait(CLOUD.everyMs)
    // 방치 골드만 쌓인 것은 화면을 끌 때 보낸다
    a.play({ gold: 999, lastSeen: now })
    await a.wait(CLOUD.everyMs)
    expect(net.log).toHaveLength(1)
    await a.cloud.push()
    await a.cloud.push()
    expect(net.log).toHaveLength(2)
    expect(onServer()).toMatchObject({ bestStage: 1, gold: 999 })
  })

  test('끊기면 알리고, 다음 차례에 다시 보낸다', async () => {
    const a = device()
    await link(a)
    net.down = true
    a.play({ bestStage: 3 })
    await a.wait(CLOUD.everyMs)
    expect(a.cloud.problem).toBe('offline')
    net.down = false
    await a.wait(CLOUD.everyMs)
    expect(a.cloud.problem).toBeNull()
    expect(onServer().bestStage).toBe(3)
  })

  test('보냈는데 답을 못 받은 기록은 내 것으로 알아본다', async () => {
    const a = device()
    await link(a)
    net.loseAnswer = true
    a.play({ bestStage: 3 })
    await a.cloud.push()
    net.loseAnswer = false
    const again = a.open()
    again.play({ bestStage: 4 })
    await again.cloud.check()
    expect(again.cloud.conflict).toBeNull()
    await again.wait(CLOUD.everyMs)
    expect(again.store.state.bestStage).toBe(4)
    expect(onServer().bestStage).toBe(4)
  })

  test('답을 잃은 뒤에도 계속 놀다가 다시 보내면, 여러 번 전에 보낸 것도 내 것으로 알아본다', async () => {
    const a = device()
    await link(a)
    net.loseAnswer = true
    a.play({ bestStage: 1 })
    await a.cloud.push()
    net.loseAnswer = false
    net.down = true
    for (let stage = 2; stage <= 12; stage++) {
      a.play({ bestStage: stage })
      await a.wait(CLOUD.everyMs)
    }
    net.down = false
    a.play({ bestStage: 13 })
    await a.wait(CLOUD.everyMs)
    await a.wait(1000)
    expect(a.cloud.conflict).toBeNull()
    expect(onServer().bestStage).toBe(13)
    // 저장이 되면 지난 것은 잊는다
    expect(a.cloud.link!.tried).toEqual([])
  })

  test('저장하는 도중에 돌아왔는데 그 저장의 답을 잃으면, 곧바로 서버를 다시 본다', async () => {
    const a = device({ bestStage: 5 })
    await link(a)
    a.play({ bestStage: 6 })
    net.loseAnswer = 'once'
    await Promise.all([a.cloud.push(), a.cloud.check()])
    expect(net.log.at(-1)).toBe('GET /api/save')
    expect(a.cloud.problem).toBeNull()
    expect(a.cloud.conflict).toBeNull()
  })

  test('기록이 너무 커서 거절되면 끊긴 것과 구별한다', async () => {
    const a = device()
    await link(a)
    a.play({ items: Array.from({ length: 2000 }, (_, i) => ({ uid: `item-${i}`, kind: 'bone-pistol', grade: 0 })) as GameState['items'] })
    await a.cloud.push()
    expect(a.cloud.problem).toBe('too-big')
  })

  test('하루 횟수를 다 쓰면 알리고, 게임은 그대로다', async () => {
    const a = device()
    await link(a)
    db.raw.exec('UPDATE saves SET writes = 300')
    a.play({ bestStage: 3 })
    await a.cloud.push()
    expect(a.cloud.problem).toBe('limited')
    expect(a.store.state.bestStage).toBe(3)
  })

  test('다른 창이 게임을 가져가면 보내지 않는다', async () => {
    const a = device()
    await link(a)
    a.open()
    net.log.length = 0
    a.play({ bestStage: 3 })
    a.store.checkOwner()
    await a.cloud.push()
    expect(net.log).toEqual([])
  })
})

describe('다른 기기에서', () => {
  test('코드로 이어하면 같은 기록이 되고, 하던 기록은 되살릴 수 있게 남는다', async () => {
    const code = await link(device({ bestStage: 12, gems: 300 }))
    const b = await joined(code, { bestStage: 1 })
    expect(b.store.state).toMatchObject({ bestStage: 12, gems: 300 })
    expect(JSON.parse(b.data[RESCUE_KEY]!).bestStage).toBe(1)
    b.play({ bestStage: 13 })
    await b.wait(CLOUD.everyMs)
    expect(onServer().bestStage).toBe(13)
  })

  test('없는 코드, 틀린 코드, 끊김을 구별한다', async () => {
    const b = device()
    expect(await b.cloud.find('7K3Q')).toBe('wrong')
    expect(await b.cloud.find('멍멍-7K3Q-M9XR-2HTW')).toBe('missing')
    net.down = true
    expect(await b.cloud.find('멍멍-7K3Q-M9XR-2HTW')).toBe('offline')
    expect(b.cloud.link).toBeNull()
  })

  test('다른 기기가 앞서 갔고 이 기기는 그대로면 켤 때 받아 온다', async () => {
    const a = device({ bestStage: 5 })
    const b = await joined(await link(a))
    b.play({ bestStage: 8 })
    await b.cloud.push()
    // 이 기기는 방치 골드만 쌓였다
    a.play({ gold: 50, lastSeen: now + 5 })
    a.store.save()
    const again = a.open()
    await again.cloud.check()
    expect(again.store.state.bestStage).toBe(8)
    expect(again.reloads).toBe(1)
    expect(again.cloud.conflict).toBeNull()
    // 저절로 받아 온 것은 되살릴 기록을 밀어내지 않는다
    expect(again.data[RESCUE_KEY]).toBeUndefined()
    expect(again.open().store.state.bestStage).toBe(8)
  })

  test('둘 다 따로 했으면 고를 때까지 서버와 기기를 모두 그대로 둔다', async () => {
    const a = device({ bestStage: 5 })
    const b = await joined(await link(a))
    b.play({ bestStage: 8 })
    await b.cloud.push()
    a.play({ bestStage: 7 })
    await a.cloud.push()
    expect(a.cloud.conflict!.state.bestStage).toBe(8)
    a.play({ bestStage: 9 })
    await a.wait(CLOUD.everyMs)
    await a.cloud.push()
    expect([a.store.state.bestStage, onServer().bestStage]).toEqual([9, 8])
  })

  async function split() {
    const a = device({ bestStage: 5 })
    const b = await joined(await link(a))
    b.play({ bestStage: 8 })
    await b.cloud.push()
    a.play({ bestStage: 7 })
    await a.cloud.push()
    return { a, b }
  }

  test('이 기기의 기록을 고르면 서버가 바뀌고, 다른 기기가 그것을 받는다', async () => {
    const { a, b } = await split()
    expect(await a.cloud.keepMine()).toBe(true)
    expect(a.cloud.conflict).toBeNull()
    expect(onServer().bestStage).toBe(7)
    await b.cloud.check()
    expect(b.store.state.bestStage).toBe(7)
    // 잘못 골랐어도 고르지 않은 기록은 두 기기 모두에서 되살릴 수 있다
    expect(a.store.rescue!.bestStage).toBe(8)
    expect(b.store.rescue!.bestStage).toBe(8)
  })

  test('고르지 않은 기록을 남겨 두지 못하면 아무것도 바꾸지 않는다', async () => {
    const { a } = await split()
    a.full = true
    expect(await a.cloud.keepMine()).toBe(false)
    expect(a.cloud.conflict!.state.bestStage).toBe(8)
    expect(onServer().bestStage).toBe(8)
  })

  test('자동 편성이 팀만 바꾼 것은 따로 진행한 것으로 보지 않는다', async () => {
    const a = device({ bestStage: 5 })
    const b = await joined(await link(a))
    b.play({ bestStage: 8 })
    await b.cloud.push()
    a.play({ team: ['cat'] })
    await a.cloud.check()
    expect(a.cloud.conflict).toBeNull()
    expect(a.store.state.bestStage).toBe(8)
  })

  test('팀을 직접 짜는 사람에게는 팀도 진행이다', async () => {
    const init = newGame(now, 1)
    const a = device({ bestStage: 5, settings: { ...init.settings, autoTeam: false } })
    const b = await joined(await link(a))
    b.play({ bestStage: 8 })
    await b.cloud.push()
    a.play({ team: ['cat'] })
    await a.cloud.check()
    expect(a.cloud.conflict!.state.bestStage).toBe(8)
  })

  test('서버의 기록을 고르면 기기가 바뀌고, 하던 기록은 남겨 둔다', async () => {
    const { a } = await split()
    expect(a.cloud.takeTheirs()).toBe(true)
    expect(a.store.state.bestStage).toBe(8)
    expect(a.reloads).toBe(1)
    expect(JSON.parse(a.data[RESCUE_KEY]!).bestStage).toBe(7)
    a.play({ bestStage: 9 })
    await a.wait(CLOUD.everyMs)
    expect(onServer().bestStage).toBe(9)
  })

  test('더 새로운 버전의 기록은 받지도 덮어쓰지도 않는다', async () => {
    const a = device({ bestStage: 5 })
    const code = await link(a)
    db.raw.exec(`UPDATE saves SET rev = 2, body = '{"version":99}'`)
    a.play({ bestStage: 6 })
    await a.wait(CLOUD.everyMs)
    expect(a.cloud.problem).toBe('newer')
    await a.wait(CLOUD.everyMs)
    await a.cloud.push()
    expect(onServer()).toEqual({ version: 99 })
    expect(a.store.state.bestStage).toBe(6)
    expect(await device().cloud.find(code)).toBe('newer')
  })
})

describe('새 버전이 항목을 더했을 때', () => {
  /** 2버전 앱이 하던 대로 서버와 맞춘 기기. 켜면 새 버전으로 열린다 */
  async function oldDevice(code: string, over: Partial<GameState> = {}) {
    const a = device()
    const { version: _, walk: __, greet: ___, ...rest } = { ...newGame(now, 1), bestStage: 24, ...over }
    const save = { ...rest, version: 2 }
    const linked = { code, rev: 1, savedAt: now, synced: progressMark(save as any), tried: [] as string[] }
    /** 옛 버전으로 더 진행해 기기에 저장한 것 */
    const keep = (later: object, over = {}) => {
      a.data['guard-dog'] = JSON.stringify(later)
      a.data[CLOUD_KEY] = JSON.stringify({ ...linked, ...over })
    }
    keep(save)
    return { save, keep, open: a.open }
  }
  async function oldServer(save: object, code: string) {
    const res = await send('/api/saves', { method: 'POST', body: JSON.stringify(save), headers: { Authorization: `Bearer ${code}` } })
    expect(res.status).toBe(201)
  }
  const CODE = makeCode((n) => new Uint8Array(n).fill(7))

  test('맞춰 둔 기기가 새 버전으로 열려도 바뀐 것이 없으면 보내지 않는다', async () => {
    const { save, open } = await oldDevice(CODE)
    await oldServer(save, CODE)
    const a = open()
    expect(a.store.state.version).toBe(3)
    net.log = []
    await a.cloud.check()
    await a.wait(CLOUD.everyMs)
    expect(net.log).toEqual(['GET /api/save'])
    expect(a.cloud.conflict).toBeNull()
  })

  test('두 기기가 차례로 새 버전이 되어도, 앞서 간 쪽을 묻지 않고 받는다', async () => {
    const { save, open } = await oldDevice(CODE)
    await oldServer(save, CODE)
    const a = open()
    a.play({ bestStage: 26 })
    await a.cloud.push()
    const b = (await oldDevice(CODE)).open()
    await b.cloud.check()
    expect(b.cloud.conflict).toBeNull()
    expect(b.store.state.bestStage).toBe(26)
  })

  test('한 기기가 새 버전을 열어 보기만 했으면, 옛 버전으로 더 진행한 기기가 새 버전이 되어도 묻지 않는다', async () => {
    const { save, open } = await oldDevice(CODE)
    await oldServer(save, CODE)
    const old = await oldDevice(CODE)
    const looked = open()
    await looked.cloud.check()
    looked.play({ gold: 5 })
    await looked.cloud.push()
    old.keep({ ...old.save, bestStage: 26 })
    const b = old.open()
    await b.cloud.check()
    expect(b.cloud.conflict).toBeNull()
    await b.cloud.push()
    expect(onServer()).toMatchObject({ version: 3, bestStage: 26 })
    // 열어 보기만 했던 기기도 그대로 받는다
    await looked.cloud.check()
    expect(looked.cloud.conflict).toBeNull()
    expect(looked.store.state.bestStage).toBe(26)
  })

  test('다른 기기의 옛 기록을 받은 새 버전도, 새로 진행하기 전에는 새 모양으로 덮어쓰지 않는다', async () => {
    const { save, open } = await oldDevice(CODE)
    await oldServer(save, CODE)
    const further = { ...save, bestStage: 26 }
    const put = await send('/api/save', { method: 'PUT', body: JSON.stringify(further), headers: { Authorization: `Bearer ${CODE}`, 'If-Match': '1' } })
    expect(put.status).toBe(200)
    const a = open()
    await a.cloud.check()
    expect(a.store.state.bestStage).toBe(26)
    a.play({ gold: 5 })
    await a.cloud.push()
    expect(onServer()).toMatchObject({ version: 2, bestStage: 26 })
    a.play({ bestStage: 27 })
    await a.cloud.push()
    expect(onServer()).toMatchObject({ version: 3, bestStage: 27 })
    // 한 번 새 모양이 된 뒤에는 하던 대로 저장한다
    a.play({ gold: 9 })
    await a.cloud.push()
    expect(onServer().gold).toBe(9)
  })

  test('혼자 쓰는 기기가 답을 잃고 더 진행한 뒤 새 버전이 되어도, 자기 기록을 두고 묻지 않는다', async () => {
    const { save, open, keep } = await oldDevice(CODE)
    const sent = { ...save, bestStage: 25 }
    await oldServer(sent, CODE)
    keep({ ...save, bestStage: 26 }, { rev: 0, tried: [progressMark(sent as any)] })
    const a = open()
    await a.cloud.push()
    expect(a.cloud.conflict).toBeNull()
    await a.wait(CLOUD.everyMs)
    expect(onServer()).toMatchObject({ version: 3, bestStage: 26 })
  })

  test('새 버전이 되기 전에 따로 진행했으면 고르게 한다', async () => {
    const { save, open } = await oldDevice(CODE)
    await oldServer(save, CODE)
    const a = open()
    a.play({ bestStage: 26 })
    await a.cloud.push()
    const old = await oldDevice(CODE)
    const b = old.open()
    b.data['guard-dog'] = JSON.stringify({ ...old.save, bestStage: 25 })
    const later = b.open()
    await later.cloud.check()
    expect(later.cloud.conflict?.state.bestStage).toBe(26)
    expect(later.store.state.bestStage).toBe(25)
  })

  test('두 기기가 저마다 새 동료를 맞고 인사를 해도 기록이 갈라졌다고 하지 않는다', async () => {
    const past = { bestStage: 60 }
    const { save, open } = await oldDevice(CODE, past)
    await oldServer(save, CODE)
    const a = open()
    expect(a.store.state.greet).toHaveLength(5)
    a.play({ bestStage: 61 })
    await a.cloud.push()
    // 자동 편성이 다른 팀을 짜 두었으면 합류한 레벨도 다르다
    const companions = { ...save.companions, chick: { ...newCompanion(), level: 9 } }
    const b = (await oldDevice(CODE, { ...past, companions, team: ['chick'] })).open()
    b.store.dispatch({ type: 'greeted' })
    await b.cloud.check()
    expect(b.cloud.conflict).toBeNull()
    expect(b.store.state.bestStage).toBe(61)
  })

  test('산책 장면을 본 것은 따로 진행한 것으로 보지 않는다', async () => {
    const a = device({ walk: 'leaving' })
    const b = await joined(await link(a))
    b.store.dispatch({ type: 'walk-home' })
    a.play({ bestStage: 7 })
    await a.cloud.push()
    await b.cloud.check()
    expect(b.cloud.conflict).toBeNull()
    expect(b.store.state.bestStage).toBe(7)
  })
})

describe('기기의 기록이 깨졌을 때', () => {
  test('새로 시작한 기록으로 서버를 덮어쓰지 않고 고르게 한다', async () => {
    const a = device({ bestStage: 9 })
    await link(a)
    a.data['guard-dog'] = '{oops'
    const again = a.open()
    again.cloud.distrust()
    again.play({ bestStage: 1 })
    await again.wait(CLOUD.everyMs)
    expect(onServer().bestStage).toBe(9)
    expect(again.cloud.conflict!.state.bestStage).toBe(9)
    expect(again.cloud.takeTheirs()).toBe(true)
    expect(again.store.state.bestStage).toBe(9)
  })

  test('게임 서버가 아닌 곳에서 온 답은 끊긴 것으로 본다', async () => {
    const a = device({ bestStage: 5 })
    await link(a)
    for (const res of [new Response('<html>', { status: 200 }), new Response('{}', { status: 200 }), new Response('없는 주소예요', { status: 404 }), new Response('{}', { status: 404 })]) {
      const cloud = new Cloud(a.store, { getItem: (k) => a.data[k] ?? null, setItem() {} }, { fetch: async () => res, now: () => now })
      await cloud.check()
      expect(cloud.problem).toBe('offline')
      expect(cloud.link).not.toBeNull()
    }
  })
})

describe('지우기', () => {
  test('서버에서 지우면 기기 기록만 남고 더 보내지 않는다', async () => {
    const a = device({ bestStage: 5 })
    const code = await link(a)
    expect(await a.cloud.remove()).toBe(true)
    expect(a.cloud.link).toBeNull()
    expect(await device().cloud.find(code)).toBe('missing')
    net.log.length = 0
    a.play({ bestStage: 6 })
    await a.wait(CLOUD.everyMs)
    expect(net.log).toEqual([])
    expect(a.open().cloud.link).toBeNull()
  })

  test('끊겨서 못 지웠으면 지웠다고 하지 않는다', async () => {
    const a = device()
    await link(a)
    net.down = true
    expect(await a.cloud.remove()).toBe(false)
    expect(a.cloud.link).not.toBeNull()
  })

  test('다른 기기에서 지운 코드면 알리고 멈춘다. 기기 기록은 그대로다', async () => {
    const a = device({ bestStage: 5 })
    const b = await joined(await link(a))
    await b.cloud.remove()
    a.play({ bestStage: 6 })
    await a.cloud.push()
    expect(a.cloud.link).toBeNull()
    expect(a.cloud.problem).toBe('gone')
    a.cloud.seen()
    expect(a.cloud.problem).toBeNull()
    expect(a.store.state.bestStage).toBe(6)
  })
})

describe('권하기', () => {
  test('5스테이지를 깬 뒤 한 번만 권한다. 이미 켰으면 권하지 않는다', async () => {
    const a = device({ bestStage: 4 })
    expect(a.cloud.shouldOffer).toBe(false)
    a.play({ bestStage: 5 })
    expect(a.cloud.shouldOffer).toBe(true)
    a.cloud.offered()
    expect(a.cloud.shouldOffer).toBe(false)
    expect(a.open().cloud.shouldOffer).toBe(false)
    const b = device({ bestStage: 9 })
    await link(b)
    expect(b.cloud.shouldOffer).toBe(false)
  })
})
