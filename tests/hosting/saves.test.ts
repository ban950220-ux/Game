import { beforeEach, expect, test } from 'vitest'
import { LIMITS, saves } from '../../hosting/saves'
import { newGame } from '../../src/core/state'
import { memoryDb } from './memoryDb'

const DAY = 86_400_000
const NOW = Date.parse('2027-01-02T12:00:00Z')
const [A, B] = ['7K3QM9XR2HTW', 'ABCDEFGH2345']
const save = (gold: number) => JSON.stringify({ ...newGame(0, 1), gold })
let db: ReturnType<typeof memoryDb>
beforeEach(() => { db = memoryDb() })

const call = (method: string, path: string, { code = A as string | null, body, rev, now = NOW }: { code?: string | null; body?: string; rev?: number | string; now?: number } = {}) =>
  saves(new Request(`https://game.example${path}`, {
    method, body, headers: { ...(code && { Authorization: `Bearer ${code}` }), ...(rev !== undefined && { 'If-Match': String(rev) }) },
  }), db, now)
const create = (body = save(1), over = {}) => call('POST', '/api/saves', { body, ...over })
const read = (over = {}) => call('GET', '/api/save', over)
const put = (body: string, rev: number | string | undefined, over = {}) => call('PUT', '/api/save', { body, rev, ...over })
const rows = () => db.raw.prepare('SELECT * FROM saves').all()

test('만들고, 읽고, 덮어쓰고, 지운다', async () => {
  const made = await create(save(1))
  expect(made.status).toBe(201)
  expect(await made.json()).toEqual({ rev: 1, savedAt: NOW })
  expect(await (await read()).json()).toEqual({ rev: 1, savedAt: NOW, save: JSON.parse(save(1)) })

  const wrote = await put(save(2), 1, { now: NOW + 5000 })
  expect([wrote.status, await wrote.json()]).toEqual([200, { rev: 2, savedAt: NOW + 5000 }])
  expect((await (await read()).json()).save.gold).toBe(2)

  expect((await call('DELETE', '/api/save')).status).toBe(204)
  expect((await read()).status).toBe(404)
  expect(rows()).toEqual([])
})

test('그사이 다른 기기가 저장했으면 덮어쓰지 않고 그 기록을 돌려준다', async () => {
  await create(save(1))
  await put(save(2), 1)
  const late = await put(save(3), 1)
  expect(late.status).toBe(409)
  expect(await late.json()).toMatchObject({ rev: 2, save: { gold: 2 } })
  expect((await (await read()).json()).save.gold).toBe(2)
})

test('코드마다 자기 기록만 보인다. 없는 코드와 틀린 코드는 열리지 않는다', async () => {
  await create(save(1))
  await create(save(2), { code: B })
  expect((await (await read({ code: B })).json()).save.gold).toBe(2)
  for (const method of ['GET', 'PUT', 'DELETE']) {
    const res = await call(method, '/api/save', { code: 'ZZZZZZZZZZZZ', rev: 1, ...(method === 'PUT' && { body: save(9) }) })
    expect(res.status, method).toBe(404)
  }
  for (const code of [null, 'short', '7K3QM9XR2HT0']) expect((await read({ code })).status, String(code)).toBe(401)
  expect(rows()).toHaveLength(2)
})

test('같은 코드로 다시 만들면 새로 만들지 않고 있는 기록을 알려 준다', async () => {
  await create(save(1))
  const again = await create(save(5))
  expect(again.status).toBe(409)
  expect(await again.json()).toMatchObject({ rev: 1, save: { gold: 1 } })
})

test('64KB를 넘거나 게임 기록이 아니면 받지 않는다', async () => {
  await create()
  const big = JSON.stringify({ version: 2, pad: '가'.repeat(LIMITS.bytes / 3) })
  expect((await create(big, { code: B })).status).toBe(413)
  expect((await put(big, 1)).status).toBe(413)
  for (const odd of ['', '{', '[]', '"글자"', 'null', '{"gold":1}']) {
    expect((await create(odd, { code: B })).status, odd).toBe(400)
    expect((await put(odd, 1)).status, odd).toBe(400)
  }
  expect((await put(save(2), undefined)).status).toBe(400)
  expect((await put(save(2), 'abc')).status).toBe(400)
  expect((await (await read()).json()).rev).toBe(1)
})

test('기록 하나에 하루 300번까지 저장한다. 다음 날에는 다시 된다', async () => {
  await create()
  for (let i = 1; i <= LIMITS.writesPerDay; i++) expect((await put(save(i), i)).status, String(i)).toBe(200)
  const over = await put(save(0), LIMITS.writesPerDay + 1)
  expect(over.status).toBe(429)
  expect((await (await read()).json()).rev).toBe(LIMITS.writesPerDay + 1)
  expect((await put(save(0), LIMITS.writesPerDay + 1, { now: NOW + DAY })).status).toBe(200)
})

const nth = (i: number) => `ABCDEFGH${String(i).padStart(4, 'Z').replace(/[01]/g, (d) => 'XY'[Number(d)]!)}`

test('새 코드는 모두 합쳐 하루 20개까지 만든다. 만들고 지우기를 되풀이해도 마찬가지다', async () => {
  for (let i = 0; i < LIMITS.newPerDay; i++) {
    expect((await create(save(1), { code: nth(i) })).status, nth(i)).toBe(201)
    await call('DELETE', '/api/save', { code: nth(i) })
  }
  expect((await create()).status).toBe(429)
  expect((await create(save(1), { now: NOW + DAY })).status).toBe(201)
  expect(db.raw.prepare('SELECT * FROM days').all()).toHaveLength(1)
})

test('기록은 모두 100개까지다', async () => {
  for (let i = 0; i < LIMITS.records; i++) {
    const day = NOW + Math.floor(i / LIMITS.newPerDay) * DAY
    expect((await create(save(1), { code: nth(i), now: day })).status, nth(i)).toBe(201)
  }
  expect((await create(save(1), { now: NOW + 30 * DAY })).status).toBe(507)
  expect(rows()).toHaveLength(LIMITS.records)
})

test('1년 동안 저장이 없는 기록은 누가 새로 만들 때 지운다', async () => {
  await create(save(1))
  await create(save(2), { code: B, now: NOW + 100 * DAY })
  await create(save(3), { code: 'MMMMMMMMMMMM', now: NOW + 366 * DAY })
  expect((await read()).status).toBe(404)
  expect((await read({ code: B })).status).toBe(200)
})

test('코드는 표에 남지 않고, 답은 어디에도 남겨 두지 않게 한다', async () => {
  const made = await create()
  const kept = JSON.stringify(rows())
  expect(kept).not.toContain(A)
  expect(rows()[0]).toMatchObject({ id: expect.stringMatching(/^[0-9a-f]{64}$/) })
  for (const res of [made, await read(), await put(save(2), 1), await put(save(2), 1), await read({ code: B }), await read({ code: null })]) {
    expect(res.headers.get('Cache-Control'), String(res.status)).toBe('no-store')
    expect(res.headers.get('Access-Control-Allow-Origin')).toBeNull()
  }
})

test('없는 주소와 방법은 거절하고, 데이터베이스가 멈추면 503을 준다', async () => {
  expect((await call('GET', '/api/other')).status).toBe(404)
  expect((await call('GET', '/api/saves')).status).toBe(405)
  expect((await call('POST', '/api/save', { body: save(1) })).status).toBe(405)
  const broken = { prepare() { throw new Error('한도 초과') } }
  const res = await saves(new Request('https://game.example/api/save', { headers: { Authorization: `Bearer ${A}` } }), broken, NOW)
  expect(res.status).toBe(503)
  expect(await res.text()).not.toContain('한도 초과')
})

test('하루에 만들 수 있는 수를 넘긴 요청은 기록 전체를 훑지 않고 거절한다', async () => {
  db.raw.prepare('INSERT INTO days (day, created) VALUES (?, ?)').run('2027-01-02', LIMITS.newPerDay)
  const asked: string[] = []
  const { prepare } = db
  db.prepare = (sql) => { asked.push(sql); return prepare(sql) }
  expect((await create()).status).toBe(429)
  expect(asked.filter((sql) => /COUNT|DELETE/.test(sql))).toEqual([])
})

test('크기를 알리지 않은 큰 요청은 끝까지 받지 않고 거절한다', async () => {
  let sent = 0
  const endless = new ReadableStream<Uint8Array>({
    pull(c) {
      if (++sent > 1000) c.close()
      else c.enqueue(new Uint8Array(16 * 1024))
    },
  })
  const init: RequestInit & { duplex: 'half' } = { method: 'POST', body: endless, duplex: 'half', headers: { Authorization: `Bearer ${A}` } }
  expect((await saves(new Request('https://game.example/api/saves', init), db, NOW)).status).toBe(413)
  expect(sent).toBeLessThan(20)
})
