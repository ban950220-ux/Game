import type { Browser, Page } from '@playwright/test'
import { readCode } from '../../src/core/code'
import type { GameState } from '../../src/core/state'
import { expect, open, readSave, setHidden, test as base } from './helpers'
import { startServer, type GameServer } from './server'

const test = base.extend<{ server: GameServer }>({
  server: async ({}, use) => {
    const server = await startServer()
    await use(server)
    server.close()
  },
  baseURL: ({ server }, use) => use(server.url),
})

/** 기록이 따로인 다른 기기 */
async function device(browser: Browser, server: GameServer, over: Partial<GameState>): Promise<Page> {
  const page = await (await browser.newContext({ baseURL: server.url, viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage()
  await open(page, over)
  return page
}
async function openCloud(page: Page) {
  await page.getByRole('button', { name: '설정' }).click()
  await page.getByRole('button', { name: '이어하기 열기' }).click()
  return page.getByRole('dialog', { name: '이어하기' })
}
async function makeCode(page: Page): Promise<string> {
  const dialog = await openCloud(page)
  await dialog.getByRole('button', { name: '이어하기 코드 만들기' }).click()
  const code = await dialog.getByLabel('이어하기 코드').textContent()
  await dialog.getByRole('button', { name: '닫기' }).click()
  return code!
}
async function enterCode(page: Page, code: string) {
  const dialog = await openCloud(page)
  await dialog.getByLabel('받아 둔 코드').fill(code)
  await dialog.getByRole('button', { name: '코드로 이어하기' }).click()
}
async function join(page: Page, code: string) {
  await enterCode(page, code)
  await reloaded(page, () => page.getByRole('dialog', { name: '이 기록으로 이어할까요?' }).getByRole('button', { name: '이어하기' }).click())
}
/** 기록을 바꾸면 게임이 새로 열린다. 다 열린 뒤에 이어 간다 */
async function reloaded(page: Page, act: () => Promise<void>) {
  const load = page.waitForEvent('load')
  await act()
  await load
  await expect(page.getByTestId('prep')).toBeVisible()
}
const onServer = (server: GameServer) => {
  const row = server.db.raw.prepare('SELECT body FROM saves').get() as { body: string } | undefined
  return row && (JSON.parse(row.body) as GameState)
}
/** 게임 안에서 진행한 것처럼 기록을 바꾸고, 화면을 꺼서 저장하게 한다 */
async function play(page: Page, bestStage: number) {
  await page.evaluate((bestStage) => {
    const store = window.guardDog!.store
    store.update((s) => ({ ...s, bestStage }))
  }, bestStage)
  await setHidden(page, true)
  await setHidden(page, false)
}

test('코드를 만들고 다른 기기에서 넣으면 이어진다. 다른 기기에서 한 것은 돌아와서 켤 때 받는다', async ({ page, browser, server }) => {
  await open(page, { bestStage: 12, gems: 340 })
  const code = await makeCode(page)
  expect(code).toMatch(/^멍멍(-[0-9A-Z]{4}){3}$/)
  expect(readCode(code)).not.toBeNull()

  const other = await device(browser, server, { bestStage: 1 })
  await enterCode(other, code.toLowerCase())
  const ask = other.getByRole('dialog', { name: '이 기록으로 이어할까요?' })
  await expect(ask).toContainText('주방 2-2 통과')
  await expect(ask).toContainText('침실 1-1 통과')
  await reloaded(other, () => ask.getByRole('button', { name: '이어하기' }).click())
  await expect(other.getByTestId('prep')).toContainText('주방 2-3')
  await expect(other.getByTestId('gems')).toHaveText('340')

  await play(other, 14)
  await expect.poll(() => onServer(server)?.bestStage).toBe(14)
  await page.reload()
  await expect(page.getByTestId('prep')).toContainText('주방 2-5')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('두 기기에서 따로 진행하면 나란히 보여 주고, 고른 기록으로 이어진다', async ({ page, browser, server }) => {
  await open(page, { bestStage: 12 })
  const code = await makeCode(page)
  const other = await device(browser, server, {})
  await join(other, code)
  await expect(other.getByTestId('prep')).toContainText('주방 2-3')
  await play(other, 15)
  await expect.poll(() => onServer(server)?.bestStage).toBe(15)

  await play(page, 13)
  const ask = page.getByRole('dialog', { name: '기록이 두 개예요' })
  await expect(ask).toContainText('주방 2-3 통과')
  await expect(ask).toContainText('주방 2-5 통과')
  // 미뤄 두면 서버도 기기도 그대로다. 설정에서 다시 고를 수 있다
  await ask.getByRole('button', { name: /나중에/ }).click()
  await expect(ask).toHaveCount(0)
  expect(onServer(server)?.bestStage).toBe(15)
  await (await openCloud(page)).getByRole('button', { name: '두 기록 중 고르기' }).click()
  await page.getByRole('button', { name: '이 기기의 기록으로 하기' }).click()
  await expect.poll(() => onServer(server)?.bestStage).toBe(13)
  await page.getByRole('button', { name: '설정' }).click()
  await page.getByRole('button', { name: /이전 기록 되살리기/ }).click()
  await expect(page.getByRole('dialog', { name: '이전 기록을 되살릴까요?' })).toContainText('주방 2-5 통과')
  await page.getByRole('button', { name: '취소' }).click()

  // 이번에는 다른 기기에서 서버의 것을 고른다
  await play(other, 16)
  await reloaded(other, () => other.getByRole('button', { name: '다른 기기의 기록으로 하기' }).click())
  await expect(other.getByTestId('prep')).toContainText('주방 2-4')
  expect((await readSave(other)).bestStage).toBe(13)
  // 고르지 않은 기록은 설정에서 되살릴 수 있다
  await other.getByRole('button', { name: '설정' }).click()
  await other.getByRole('button', { name: /이전 기록 되살리기/ }).click()
  await expect(other.getByRole('dialog', { name: '이전 기록을 되살릴까요?' })).toContainText('주방 2-6 통과')
})

test('서버가 멈춰도 전투는 계속되고, 돌아오면 저장된다', async ({ page, server }) => {
  await open(page, { bestStage: 3 }, { speed: 5 })
  await makeCode(page)
  server.down = true
  await play(page, 4)
  await page.getByRole('button', { name: '설정' }).click()
  await page.getByRole('button', { name: '이어하기 열기' }).click()
  await expect(page.getByRole('alert')).toContainText('지금은 서버에 저장하지 못하고 있어요')
  await page.getByRole('button', { name: '닫기' }).click()
  await page.getByRole('button', { name: '바로 출전' }).click()
  const time = () => page.getByTestId('battle').getAttribute('data-time').then(Number)
  await expect.poll(time).toBeGreaterThan(3)
  expect((await readSave(page)).bestStage).toBe(4)
  expect(onServer(server)?.bestStage).toBe(3)
  server.down = false
  await setHidden(page, true)
  await expect.poll(() => onServer(server)?.bestStage).toBe(4)
})

test('서버가 멈춘 채로 켜도 게임이 열린다', async ({ page, server }) => {
  await open(page, { bestStage: 3 })
  await makeCode(page)
  server.down = true
  await page.reload()
  await expect(page.getByTestId('prep')).toContainText('침실 1-4')
})

test('서버에서 지우면 그 코드로 열리지 않고, 기기의 기록은 남는다', async ({ page, browser, server }) => {
  await open(page, { bestStage: 12 })
  const code = await makeCode(page)
  const other = await device(browser, server, { bestStage: 2 })
  await join(other, code)
  await expect(other.getByTestId('prep')).toContainText('주방 2-3')

  const dialog = await openCloud(page)
  await dialog.getByRole('button', { name: '서버에서 지우기' }).click()
  await dialog.getByRole('button', { name: '지우기', exact: true }).click()
  await expect(dialog.getByRole('status')).toContainText('서버의 기록을 지웠어요')
  expect(onServer(server)).toBeUndefined()
  await dialog.getByLabel('받아 둔 코드').fill(code)
  await dialog.getByRole('button', { name: '코드로 이어하기' }).click()
  await expect(dialog.getByRole('alert')).toContainText('이 코드의 기록이 없어요')
  expect((await readSave(page)).bestStage).toBe(12)

  // 같은 코드를 쓰던 다른 기기는 다음에 켤 때 알고, 하던 기록으로 계속한다
  await other.reload()
  await expect(other.getByTestId('prep')).toContainText('주방 2-3')
  const gone = other.getByRole('dialog', { name: '서버의 기록이 지워졌어요' })
  await expect(gone).toContainText('이 기기의 기록은 그대로예요')
  await gone.getByRole('button', { name: '알겠어요' }).click()
  await expect(other.getByRole('dialog')).toHaveCount(0)
})

test('5스테이지를 깨면 한 번만 권한다', async ({ page }) => {
  await open(page, { bestStage: 5 }, { offer: true })
  await page.getByRole('dialog', { name: '기록을 지켜 둘까요?' }).getByRole('button', { name: '나중에' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.reload()
  await expect(page.getByTestId('prep')).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('기록이 깨지면 지난 기록을 되살릴 수 있다', async ({ page }) => {
  await open(page, { bestStage: 12 })
  await expect(page.getByTestId('prep')).toContainText('주방 2-3')
  // 게임이 닫히며 다시 저장하지 않게, 빈 주소로 나간 뒤에 깨뜨린다
  await page.goto('/manifest.webmanifest')
  await page.evaluate(() => localStorage.setItem('guard-dog', '{oops'))
  await page.goto('/?seed=1')
  await page.getByRole('button', { name: '지난 기록 되살리기' }).click()
  await reloaded(page, () => page.getByRole('dialog', { name: '이전 기록을 되살릴까요?' }).getByRole('button', { name: '바꾸기' }).click())
  await expect(page.getByTestId('prep')).toContainText('주방 2-3')
})

test('미룬 뒤에 다른 기기가 또 저장했으면, 고른 다음 다시 묻는다', async ({ page, browser, server }) => {
  await open(page, { bestStage: 12 })
  const code = await makeCode(page)
  const other = await device(browser, server, {})
  await join(other, code)
  await play(other, 15)
  await expect.poll(() => onServer(server)?.bestStage).toBe(15)
  await play(page, 13)
  const ask = page.getByRole('dialog', { name: '기록이 두 개예요' })
  await ask.getByRole('button', { name: /나중에/ }).click()
  await play(other, 16)
  await expect.poll(() => onServer(server)?.bestStage).toBe(16)
  await (await openCloud(page)).getByRole('button', { name: '두 기록 중 고르기' }).click()
  await page.getByRole('button', { name: '이 기기의 기록으로 하기' }).click()
  await expect(ask).toContainText('주방 2-6 통과')
  expect(onServer(server)?.bestStage).toBe(16)
})

test('기록만 지워지고 코드는 남았으면, 새 게임으로 서버를 덮어쓰지 않고 묻는다', async ({ page, server }) => {
  await open(page, { bestStage: 12 })
  await makeCode(page)
  await page.goto('/manifest.webmanifest')
  await page.evaluate(() => localStorage.removeItem('guard-dog'))
  // open이 기록을 다시 넣지 않도록 새 창에서 연다
  const again = await page.context().newPage()
  await again.goto('/?seed=1')
  const ask = again.getByRole('dialog', { name: '기록이 두 개예요' })
  await reloaded(again, () => ask.getByRole('button', { name: '다른 기기의 기록으로 하기' }).click())
  await expect(again.getByTestId('prep')).toContainText('주방 2-3')
  expect(onServer(server)?.bestStage).toBe(12)
})

test.describe('설치한 게임', () => {
  test.use({ serviceWorkers: 'allow' })

  test('파일은 받아 둔 것을 쓰지만 기록은 늘 서버에서 새로 받는다', async ({ page, server }) => {
    await open(page, { bestStage: 12 })
    await page.evaluate(() => navigator.serviceWorker.ready)
    await page.reload()
    await makeCode(page)
    for (const bestStage of [13, 14]) {
      server.db.raw.prepare('UPDATE saves SET rev = rev + 1, body = ?').run(JSON.stringify({ ...onServer(server), bestStage }))
      await page.reload()
      await expect(page.getByTestId('prep')).toContainText(`주방 2-${bestStage - 9}`)
    }
  })
})
