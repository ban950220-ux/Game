import { saves, type Db } from './saves'

/** 빌드한 파일 하나와 그 내용의 해시 */
export interface HostedFile {
  body: ArrayBuffer
  hash: string
}

const TYPES: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  svg: 'image/svg+xml',
  png: 'image/png',
  woff2: 'font/woff2',
  webmanifest: 'application/manifest+json',
}

/** /api/는 이어하기 기록, 나머지는 게임 파일이다. */
export async function handle(request: Request, files: Record<string, HostedFile>, db: Db | undefined, now: number): Promise<Response> {
  if (!new URL(request.url).pathname.startsWith('/api/')) return serve(request, files)
  return db ? saves(request, db, now) : new Response(null, { status: 503 })
}

/** 빌드한 게임 파일을 내준다. */
export function serve(request: Request, files: Record<string, HostedFile>): Response {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } })
  }
  const name = new URL(request.url).pathname.slice(1) || 'index.html'
  if (!Object.hasOwn(files, name)) return new Response('없는 주소예요', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })

  const { body, hash } = files[name]!
  const tag = `"${hash}"`
  const headers = {
    'Content-Type': TYPES[name.slice(name.lastIndexOf('.') + 1)] ?? 'application/octet-stream',
    // assets 안의 이름에는 해시가 있어서 내용이 바뀌면 이름도 바뀐다
    'Cache-Control': name.startsWith('assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=0, must-revalidate',
    ETag: tag,
    'X-Content-Type-Options': 'nosniff',
    'X-Robots-Tag': 'noindex',
  }
  // 중간에서 압축하면 W/가 붙어 돌아온다
  const known = request.headers.get('If-None-Match')?.split(',').map((t) => t.trim().replace(/^W\//, ''))
  if (known?.includes(tag)) return new Response(null, { status: 304, headers })
  return new Response(request.method === 'HEAD' ? null : body, { headers })
}
