import { readCode } from '../src/core/code'

/** Cloudflare D1에서 쓰는 만큼만 */
export interface Db {
  prepare(sql: string): Statement
}
export interface Statement {
  bind(...values: (string | number)[]): Statement
  first<T>(): Promise<T | null>
  run(): Promise<unknown>
}

/** 하루 쓰기 한도를 계정의 다른 서비스와 함께 쓰므로, 이 게임이 다 써 버리지 않게 막는다. 최대로 써도 하루 4만 줄 아래다 */
export const LIMITS = {
  /** 기록 하나의 크기 */
  bytes: 64 * 1024,
  /** 기록 하나에 하루 동안 저장하는 횟수 */
  writesPerDay: 300,
  /** 하루에 새로 만드는 코드. 만들고 지우기를 되풀이해도 는다 */
  newPerDay: 20,
  records: 100,
  /** 이만큼 저장이 없으면 지운다 */
  keepMs: 365 * 86_400_000,
}

interface Row {
  rev: number
  body: string
  saved_at: number
}

/**
 * 이어하기 기록을 읽고 쓴다. 코드는 주소가 아니라 머리글(Authorization)로만 받는다.
 * POST /api/saves 새 코드, GET·PUT·DELETE /api/save. PUT은 If-Match의 번호가 최신일 때만 덮어쓴다.
 */
export async function saves(request: Request, db: Db, now: number): Promise<Response> {
  const { pathname } = new URL(request.url)
  const allowed = { '/api/saves': ['POST'], '/api/save': ['GET', 'PUT', 'DELETE'] }[pathname]
  if (!allowed) return answer(404)
  if (!allowed.includes(request.method)) return answer(405, null, { Allow: allowed.join(', ') })
  const code = readCode(request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '')
  if (!code) return answer(401)
  try {
    const id = await sha256(code)
    switch (request.method) {
      case 'POST': return await create(request, db, now, id)
      case 'PUT': return await write(request, db, now, id)
      case 'DELETE': {
        const gone = await db.prepare('DELETE FROM saves WHERE id = ? RETURNING rev').bind(id).first()
        return gone ? answer(204) : missing()
      }
      default: {
        const row = await find(db, id)
        return row ? record(200, row) : missing()
      }
    }
  } catch (e) {
    console.error(e)
    return answer(503)
  }
}

async function create(request: Request, db: Db, now: number, id: string): Promise<Response> {
  const body = await readBody(request)
  if (typeof body === 'number') return answer(body)
  const row = await find(db, id)
  if (row) return record(409, row)
  const day = dayOf(now)
  // 거절할 요청이 아래에서 기록 전체를 훑어 하루 읽기 한도를 쓰지 않게 먼저 본다
  const today = await db.prepare('SELECT created FROM days WHERE day = ?').bind(day).first<{ created: number }>()
  if (today && today.created >= LIMITS.newPerDay) return answer(429)
  await db.prepare('DELETE FROM saves WHERE saved_at < ?').bind(now - LIMITS.keepMs).run()
  const { n } = (await db.prepare('SELECT COUNT(*) AS n FROM saves').first<{ n: number }>())!
  if (n >= LIMITS.records) return answer(507)
  await db.prepare('DELETE FROM days WHERE day <> ?').bind(day).run()
  const counted = await db.prepare(
    'INSERT INTO days (day, created) VALUES (?, 1) ON CONFLICT (day) DO UPDATE SET created = created + 1 WHERE created < ? RETURNING created',
  ).bind(day, LIMITS.newPerDay).first()
  if (!counted) return answer(429)
  await db.prepare('INSERT INTO saves (id, rev, body, saved_at, day, writes) VALUES (?, 1, ?, ?, ?, 0)').bind(id, body, now, day).run()
  return answer(201, JSON.stringify({ rev: 1, savedAt: now }))
}

async function write(request: Request, db: Db, now: number, id: string): Promise<Response> {
  const rev = Number(request.headers.get('If-Match') ?? NaN)
  if (!Number.isSafeInteger(rev)) return answer(400)
  const body = await readBody(request)
  if (typeof body === 'number') return answer(body)
  const day = dayOf(now)
  // 확인과 덮어쓰기를 한 문장으로 해서, 두 기기가 동시에 저장해도 하나만 된다
  const saved = await db.prepare(
    `UPDATE saves SET rev = rev + 1, body = ?, saved_at = ?, writes = CASE WHEN day = ? THEN writes + 1 ELSE 1 END, day = ?
     WHERE id = ? AND rev = ? AND (day <> ? OR writes < ?) RETURNING rev`,
  ).bind(body, now, day, day, id, rev, day, LIMITS.writesPerDay).first<{ rev: number }>()
  if (saved) return answer(200, JSON.stringify({ rev: saved.rev, savedAt: now }))
  const row = await find(db, id)
  if (!row) return missing()
  return row.rev === rev ? answer(429) : record(409, row)
}

const find = (db: Db, id: string) => db.prepare('SELECT rev, body, saved_at FROM saves WHERE id = ?').bind(id).first<Row>()

/** 게임 기록이면 그 글을, 아니면 거절할 때 쓸 번호를 준다 */
async function readBody(request: Request): Promise<string | 400 | 413> {
  if (Number(request.headers.get('Content-Length')) > LIMITS.bytes) return 413
  if (!request.body) return 400
  const decoder = new TextDecoder('utf-8', { fatal: true })
  const reader = request.body.getReader()
  let text = ''
  let size = 0
  try {
    for (let part = await reader.read(); !part.done; part = await reader.read()) {
      size += part.value.length
      if (size > LIMITS.bytes) {
        await reader.cancel()
        return 413
      }
      text += decoder.decode(part.value, { stream: true })
    }
    text += decoder.decode()
    return typeof JSON.parse(text).version === 'number' ? text : 400
  } catch {
    return 400
  }
}

/** 코드에 맞는 기록이 없다. 서버를 옛 버전으로 되돌렸을 때의 404와 구별할 수 있게 알린다 */
const missing = () => answer(404, '{"missing":true}')
const record = (status: number, { rev, body, saved_at }: Row) => answer(status, `{"rev":${rev},"savedAt":${saved_at},"save":${body}}`)

function answer(status: number, json: string | null = null, headers: Record<string, string> = {}): Response {
  return new Response(json, {
    status,
    headers: {
      'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex',
      ...(json !== null && { 'Content-Type': 'application/json; charset=utf-8' }), ...headers,
    },
  })
}

const dayOf = (now: number) => new Date(now).toISOString().slice(0, 10)

async function sha256(text: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
