import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import type { Page } from '@playwright/test'
import { expect, test } from './helpers'

const DIST = join(import.meta.dirname, '../../dist')
const TYPES: Record<string, string> = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json',
}

/** 빌드한 게임을 하위 주소(/game/)에 올린 서버. files에 넣은 것은 바꿔 내주고, null이면 없는 파일이다. */
class Host {
  files: Record<string, string | null> = {}
  private server!: Server
  url = ''

  async start() {
    this.server = createServer(async (req, res) => {
      const path = new URL(req.url!, 'http://x').pathname.replace('/game/', '') || 'index.html'
      const given = this.files[path]
      const body = given === undefined ? await readFile(join(DIST, path)).catch(() => null) : given
      res.writeHead(body === null ? 404 : 200, { 'Content-Type': TYPES[extname(path)] ?? 'application/octet-stream' })
      res.end(body ?? '')
    })
    await new Promise<void>((done) => this.server.listen(0, done))
    this.url = `http://localhost:${(this.server.address() as AddressInfo).port}/game/?seed=1`
  }

  stop() {
    this.server.closeAllConnections()
    this.server.close()
  }
}

/** 파일 이름이 바뀐 다음 버전. 옛 JS는 서버에서 사라진다. */
async function nextVersion() {
  const [html, sw] = await Promise.all(['index.html', 'sw.js'].map((f) => readFile(join(DIST, f), 'utf8')))
  const js = /assets\/index-[\w-]+\.js/.exec(html!)![0]
  const rename = (s: string) => s.replaceAll(js, 'assets/index-next.js')
  return {
    'index.html': rename(html!).replace(/<title>.*<\/title>/, '<title>다음 버전</title>'),
    'sw.js': rename(sw!).replace(/VERSION = '\w+'/, "VERSION = 'next'"),
    'assets/index-next.js': await readFile(join(DIST, js), 'utf8'),
    [js]: null,
  }
}

const playable = (page: Page) => expect(page.getByTestId('battle')).toBeVisible()
/** 새 버전을 다 받았거나 받기를 그만둘 때까지 기다린다 */
const settled = (page: Page) =>
  page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready
    await reg.update().catch(() => {})
    while (reg.installing) await new Promise((r) => setTimeout(r, 50))
  })

/** 브라우저가 스스로 하던 확인과 겹치면 한 번 더 실패할 수 있어서, 켤 때마다 다시 받아 언젠가 바뀌는지 본다 */
const becomesNext = (page: Page) =>
  expect(async () => {
    await settled(page)
    await page.reload()
    await playable(page)
    await expect(page).toHaveTitle('다음 버전', { timeout: 1000 })
  }).toPass({ timeout: 20_000 })

test.describe('새 버전', () => {
  test.use({ serviceWorkers: 'allow' })
  const host = new Host()
  test.beforeEach(async ({ page }) => {
    host.files = {}
    await host.start()
    await page.goto(host.url)
    await playable(page)
    await page.evaluate(() => navigator.serviceWorker.ready)
  })
  test.afterEach(() => host.stop())

  test('올라온 새 버전은 하던 게임을 끊지 않고, 다음에 켤 때 바뀐다', async ({ page }) => {
    host.files = await nextVersion()
    await settled(page)
    await expect(page).toHaveTitle('오늘도 지켜멍')
    await page.reload()
    await expect(page).toHaveTitle('다음 버전')
    await playable(page)
  })

  test('새 파일 하나를 못 받으면 옛 버전으로 계속하고, 고쳐지면 바뀐다', async ({ page }) => {
    const next = await nextVersion()
    host.files = { ...next, 'icons/icon-192.png': null }
    await settled(page)
    await page.reload()
    await playable(page)
    await expect(page).toHaveTitle('오늘도 지켜멍')
    await settled(page)
    host.files = next
    await becomesNext(page)
  })

  test('올리는 도중이라 옛 화면과 새 파일이 섞여 있어도 빈 화면이 되지 않는다', async ({ page }) => {
    const { 'index.html': html, ...rest } = await nextVersion()
    host.files = rest
    await settled(page)
    host.files = { ...rest, 'index.html': html! }
    await page.reload()
    await playable(page)
    await becomesNext(page)
  })
})
