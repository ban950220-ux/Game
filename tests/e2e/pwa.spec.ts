import { readFile } from 'node:fs/promises'
import { expect, menu, open, readSave, test } from './helpers'

test.describe('홈 화면에 추가', () => {
  test.use({ serviceWorkers: 'allow' })

  test('한 번 연 뒤에는 인터넷이 끊겨도 열리고, 그림과 글꼴도 그대로다', async ({ page, context }) => {
    await open(page, { bestStage: 6, gold: 100 })
    await page.evaluate(() => navigator.serviceWorker.ready)
    await context.setOffline(true)
    const failed: string[] = []
    page.on('requestfailed', (r) => failed.push(r.url()))
    await page.reload()
    await expect(page.getByTestId('prep')).toContainText('침실 1-7')
    await menu(page, '뽑기')
    await expect(page.getByRole('button', { name: /10번 뜯기/ })).toBeVisible()
    expect(await page.evaluate(() => document.fonts.check('20px Jua', '강아지'))).toBe(true)
    expect(failed).toEqual([])
  })

  test('앱 이름과 아이콘이 갖춰져 있다', async ({ page, request }) => {
    await open(page)
    const href = await page.locator('link[rel=manifest]').getAttribute('href')
    const manifest = await (await request.get(new URL(href!, page.url()).href)).json()
    expect(manifest).toMatchObject({ name: '오늘도 지켜멍', display: 'standalone', lang: 'ko' })
    expect(manifest.icons.map((i: { sizes: string }) => i.sizes)).toEqual(expect.arrayContaining(['192x192', '512x512']))
    const touch = await page.locator('link[rel=apple-touch-icon]').getAttribute('href')
    for (const src of [...manifest.icons.map((i: { src: string }) => i.src), touch]) {
      const icon = await request.get(new URL(src, page.url()).href)
      expect(icon.headers()['content-type']).toBe('image/png')
    }
  })
})

test('백업 파일을 다른 브라우저에서 가져오면 기록이 같다', async ({ page, browser }) => {
  await open(page, { bestStage: 12, gold: 3456, gems: 70 }, { settings: { cardStyle: 'defense' } })
  await page.getByRole('button', { name: '설정' }).click()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: '백업 만들기' }).click()
  const file = await downloading
  expect(file.suggestedFilename()).toMatch(/^지켜멍-백업-\d{4}-\d{2}-\d{2}\.json$/)
  const text = await readFile(await file.path(), 'utf8')

  const other = await (await browser.newContext()).newPage()
  await open(other, { bestStage: 1 })
  await other.getByRole('button', { name: '설정' }).click()
  await other.getByLabel('백업 불러오기').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(text) })
  const ask = other.getByRole('dialog', { name: '이 백업으로 바꿀까요?' })
  await expect(ask).toContainText('침실 어려움 1-2')
  await ask.getByRole('button', { name: '바꾸기' }).click()
  await expect(other.getByTestId('prep')).toContainText('침실 어려움 1-3')
  const { bestStage, gems, settings, dog } = await readSave(other)
  const saved = JSON.parse(text)
  expect({ bestStage, gems, settings, dog }).toEqual({ bestStage: 12, gems: 70, settings: saved.settings, dog: saved.dog })
  // 바꾸기 전 기록도 남겨 둔다
  expect(await other.evaluate(() => JSON.parse(localStorage.getItem('guard-dog-before-import')!).bestStage)).toBe(1)
  await other.context().close()
})

test('깨진 백업을 불러오면 지금 기록을 지키고 알려 준다', async ({ page }) => {
  await open(page, { bestStage: 5, gems: 70 })
  await page.getByRole('button', { name: '설정' }).click()
  await page.getByLabel('백업 불러오기').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"version":1,"gold":"많이"') })
  await expect(page.getByRole('dialog').getByRole('alert')).toContainText('백업 파일이 아니에요')
  expect(await readSave(page)).toMatchObject({ bestStage: 5, gems: 70 })
  await expect(page.getByTestId('prep')).toContainText('침실 1-6')
})

test('파일 고르기를 그만둬도 설정 창은 그대로 있다', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: '설정' }).click()
  await page.getByLabel('백업 불러오기').dispatchEvent('cancel', { bubbles: true })
  await page.waitForTimeout(200)
  await expect(page.getByRole('dialog', { name: '설정' })).toBeVisible()
})
