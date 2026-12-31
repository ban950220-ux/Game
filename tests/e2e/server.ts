import { readdirSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import { handle, type HostedFile } from '../../hosting/worker'
import { memoryDb } from '../hosting/memoryDb'

export interface GameServer {
  url: string
  db: ReturnType<typeof memoryDb>
  /** true면 기록 저장만 멈춘다. 게임 파일은 그대로 준다 */
  down: boolean
  close(): void
}

/** 올렸을 때와 같은 서버 코드를 이 컴퓨터에서 돌린다. 데이터베이스만 메모리 안의 SQLite다. */
export async function startServer(): Promise<GameServer> {
  const files: Record<string, HostedFile> = {}
  for (const name of readdirSync('dist', { recursive: true }).map(String)) {
    const path = join('dist', name)
    if (!statSync(path).isFile()) continue
    const bytes = readFileSync(path)
    files[name] = { body: bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, hash: name }
  }
  const db = memoryDb()
  const http = createServer(async (req, res) => {
    if (game.down && req.url!.startsWith('/api/')) return req.socket.destroy()
    const chunks: Buffer[] = []
    for await (const chunk of req) chunks.push(chunk as Buffer)
    const request = new Request(`http://localhost${req.url}`, {
      method: req.method, headers: req.headers as Record<string, string>, body: chunks.length > 0 ? Buffer.concat(chunks) : undefined,
    })
    const answer = await handle(request, files, db, Date.now())
    res.writeHead(answer.status, Object.fromEntries(answer.headers))
    res.end(Buffer.from(await answer.arrayBuffer()))
  })
  await new Promise<void>((ready) => http.listen(0, ready))
  const game: GameServer = {
    url: `http://localhost:${(http.address() as AddressInfo).port}`, db, down: false,
    close: () => { http.closeAllConnections(); http.close() },
  }
  return game
}
