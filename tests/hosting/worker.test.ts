import { expect, test } from 'vitest'
import { handle, serve } from '../../hosting/worker'
import { memoryDb } from './memoryDb'

const bytes = (text: string) => new TextEncoder().encode(text).buffer
const files = {
  'index.html': { body: bytes('<title>게임</title>'), hash: 'h1' },
  'sw.js': { body: bytes('// sw'), hash: 'h2' },
  'assets/index-abc.js': { body: bytes('let a'), hash: 'h3' },
  'assets/dog-abc.svg': { body: bytes('<svg/>'), hash: 'h4' },
  'assets/jua-abc.woff2': { body: bytes('font'), hash: 'h5' },
  'manifest.webmanifest': { body: bytes('{}'), hash: 'h6' },
  'icons/icon-192.png': { body: bytes('png'), hash: 'h7' },
}
const get = (path: string, init?: RequestInit) => serve(new Request(`https://game.example${path}`, init), files)

test('첫 주소는 첫 화면을 준다. 뒤에 붙은 값은 상관없다', async () => {
  for (const path of ['/', '/?seed=1']) {
    const res = get(path)
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('text/html; charset=utf-8')
    expect(await res.text()).toBe('<title>게임</title>')
  }
})

test('파일마다 맞는 종류를 알려 준다', () => {
  const type = (path: string) => get(path).headers.get('Content-Type')
  expect(type('/sw.js')).toBe('text/javascript; charset=utf-8')
  expect(type('/assets/dog-abc.svg')).toBe('image/svg+xml')
  expect(type('/assets/jua-abc.woff2')).toBe('font/woff2')
  expect(type('/manifest.webmanifest')).toBe('application/manifest+json')
  expect(type('/icons/icon-192.png')).toBe('image/png')
})

test('이름에 해시가 있는 파일은 오래, 나머지는 매번 새로 확인하게 한다', () => {
  expect(get('/assets/index-abc.js').headers.get('Cache-Control')).toBe('public, max-age=31536000, immutable')
  for (const path of ['/', '/sw.js', '/manifest.webmanifest', '/icons/icon-192.png']) {
    expect(get(path).headers.get('Cache-Control'), path).toBe('public, max-age=0, must-revalidate')
  }
})

test('바뀌지 않은 파일은 다시 보내지 않는다', () => {
  const tag = get('/sw.js').headers.get('ETag')!
  // 중간에서 압축하면 W/가 붙어 돌아온다
  for (const sent of [tag, `W/${tag}`, `"other", ${tag}`]) {
    const res = get('/sw.js', { headers: { 'If-None-Match': sent } })
    expect(res.status, sent).toBe(304)
    expect(res.body).toBeNull()
  }
  expect(get('/sw.js', { headers: { 'If-None-Match': '"other"' } }).status).toBe(200)
})

test('없는 파일은 404다. 빈 화면 대신 첫 화면을 주지 않는다', () => {
  for (const path of ['/none.js', '/assets/', '/constructor', '/%E0%A4%A']) expect(get(path).status, path).toBe(404)
})

test('읽기만 받는다', () => {
  expect(get('/', { method: 'POST' }).status).toBe(405)
  const head = get('/', { method: 'HEAD' })
  expect(head.status).toBe(200)
  expect(head.body).toBeNull()
})

test('검색에 나오지 않게 한다', () => {
  expect(get('/').headers.get('X-Robots-Tag')).toBe('noindex')
})

test('/api/는 기록 저장으로, 나머지는 파일로 보낸다', async () => {
  const db = memoryDb()
  const api = await handle(new Request('https://game.example/api/save'), files, db, 0)
  expect(api.status).toBe(401)
  expect((await handle(new Request('https://game.example/'), files, db, 0)).status).toBe(200)
  // 데이터베이스를 잇지 않고 올렸을 때도 게임은 열린다
  expect((await handle(new Request('https://game.example/'), files, undefined, 0)).status).toBe(200)
  expect((await handle(new Request('https://game.example/api/save'), files, undefined, 0)).status).toBe(503)
})
