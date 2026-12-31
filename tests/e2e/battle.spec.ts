import type { Page } from '@playwright/test'
import { expect, open, strongDog, test } from './helpers'

const card = (page: Page) => page.getByTestId('card')
const result = (page: Page) => page.getByTestId('result')
const battle = (page: Page) => page.getByTestId('battle')
const MANUAL = { settings: { autoCard: false, autoContinue: false } }

test('카드를 직접 고르며 한 판을 끝까지 진행한다', async ({ page }) => {
  await open(page, { dog: strongDog }, { ...MANUAL, speed: 20 })
  await page.getByRole('button', { name: '바로 출전' }).click()
  let picks = 0
  while (true) {
    await expect(card(page).first().or(result(page))).toBeVisible({ timeout: 30_000 })
    if (await result(page).isVisible()) break
    await expect(card(page)).toHaveCount(3)
    await card(page).first().click()
    await expect(battle(page)).not.toHaveAttribute('data-status', 'choosing')
    picks++
  }
  expect(picks).toBeGreaterThanOrEqual(5)
  await expect(result(page)).toContainText('집을 지켰어요')
})

test('손대지 않아도 끝까지 간다', async ({ page }) => {
  await open(page, {}, { settings: { autoContinue: false }, speed: 20 })
  await expect(result(page)).toBeVisible({ timeout: 60_000 })
})

test('자동 선택을 끄면 고를 때까지 전투가 멈춘다', async ({ page }) => {
  await open(page, { dog: strongDog }, { ...MANUAL, speed: 8 })
  await expect(card(page)).toHaveCount(3, { timeout: 30_000 })
  const time = await battle(page).getAttribute('data-time')
  await page.waitForTimeout(1500)
  await expect(card(page)).toHaveCount(3)
  expect(await battle(page).getAttribute('data-time')).toBe(time)
})

test('카드가 뜨자마자 누른 것은 고른 것으로 치지 않는다', async ({ page }) => {
  await open(page, { dog: strongDog }, { ...MANUAL, speed: 8 })
  await card(page).first().waitFor({ timeout: 30_000 })
  await card(page).first().dispatchEvent('click')
  await expect(card(page)).toHaveCount(3)
})

test('다시 뽑기는 2번까지 쓸 수 있다', async ({ page }) => {
  await open(page, { dog: strongDog }, { ...MANUAL, speed: 8 })
  await expect(card(page)).toHaveCount(3, { timeout: 30_000 })
  const names = () => card(page).allTextContents()
  const reroll = page.getByRole('button', { name: /다시 뽑기/ })
  const first = await names()
  await reroll.click()
  await expect.poll(names).not.toEqual(first)
  await reroll.click()
  await expect(reroll).toBeDisabled()
})

test('같은 씨앗으로 두 번 하면 결과가 같다', async ({ browser }) => {
  const play = async () => {
    const page = await browser.newPage()
    await open(page, {}, { settings: { autoContinue: false }, speed: 20, seed: 5 })
    await expect(result(page)).toBeVisible({ timeout: 60_000 })
    const seen = [await battle(page).getAttribute('data-time'), await result(page).textContent()]
    await page.close()
    return seen
  }
  const [a, b] = await Promise.all([play(), play()])
  expect(a).toEqual(b)
})

for (const [name, width, height] of [['작은 폰', 360, 640], ['큰 폰', 430, 932], ['컴퓨터', 1280, 800]] as const) {
  test(`${name}에서 넘치거나 잘리지 않는다`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await open(page, { dog: strongDog }, { ...MANUAL, speed: 8 })
    const noOverflow = async () => {
      const over = await page.evaluate(() => {
        const d = document.documentElement
        return { x: d.scrollWidth - d.clientWidth, y: d.scrollHeight - d.clientHeight }
      })
      expect(over).toEqual({ x: 0, y: 0 })
    }
    await noOverflow()
    await expect(page.getByRole('button', { name: '바로 출전' })).toBeInViewport({ ratio: 1 })
    for (const wide of [false, true]) {
      if (wide) await page.getByRole('button', { name: '크게 보기' }).click()
      await expect(card(page)).toHaveCount(3, { timeout: 30_000 })
      await noOverflow()
      for (const c of await card(page).all()) await expect(c).toBeInViewport({ ratio: 1 })
      await expect(page.getByRole('button', { name: /다시 뽑기/ })).toBeInViewport({ ratio: 1 })
    }
  })
}

test('화면 크기가 잠깐 0이 되어도 멈추지 않고 이어서 한다', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: '바로 출전' }).click()
  const time = async () => Number(await page.getByTestId('battle').getAttribute('data-time'))
  const app = page.locator('#app')
  await app.evaluate((el) => { el.style.display = 'none' })
  await page.waitForTimeout(300)
  await app.evaluate((el) => { el.style.display = '' })
  const before = await time()
  await expect.poll(time).toBeGreaterThan(before + 1)
})

for (const [width, height] of [[390, 664], [375, 667], [360, 640], [412, 732]] as const) {
  test(`세로가 짧은 화면(${width}x${height})에서도 방 아래에 검은 줄이 남지 않는다`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await open(page)
    const black = await page.locator('.stage canvas').evaluate((el: HTMLCanvasElement) => {
      const { data } = el.getContext('2d')!.getImageData(0, el.height - 1, el.width, 1)
      return Array.from({ length: el.width }, (_, x) => data[x * 4]! + data[x * 4 + 1]! + data[x * 4 + 2]!).filter((sum) => sum === 0).length
    })
    expect(black).toBe(0)
  })
}

test('방 그림 양옆에도 마루 무늬가 이어진다', async ({ page }) => {
  // 양옆이 마루 널 한 장(기준 크기 60)보다 넓게 남는 화면이다
  await page.setViewportSize({ width: 480, height: 700 })
  await open(page)
  const shot = (await battle(page).screenshot()).toString('base64')
  const colors = await page.evaluate(async (src) => {
    const img = await createImageBitmap(await (await fetch(`data:image/png;base64,${src}`)).blob())
    const strip = Math.floor(document.querySelector('.stage')!.getBoundingClientRect().left * devicePixelRatio)
    const ctx = new OffscreenCanvas(img.width, 1).getContext('2d')!
    // 출전 준비 창에 가리지 않는 아래쪽을 본다
    ctx.drawImage(img, 0, -Math.round(img.height * 0.78))
    const { data } = ctx.getImageData(0, 0, strip, 1)
    return Array.from({ length: strip }, (_, x) => data.slice(x * 4, x * 4 + 3).join())
  }, shot)
  // 밝은 널, 널 사이 줄, 어두운 널
  expect(colors).toEqual(expect.arrayContaining(['217,165,111', '181,127,76', '209,154,99']))
})

/** 화면 점에 어긋나게 붙이면 열 배쯤 느리다. 매 장면 화면을 다 덮는 방 배경은 딱 맞춰 붙여야 한다. */
test('방 배경은 화면 점에 딱 맞춰 그린다', async ({ page }) => {
  await page.addInitScript(() => {
    const draw = CanvasRenderingContext2D.prototype.drawImage as (...a: any[]) => void
    const seen = ((window as any).bigDraws = [] as string[])
    CanvasRenderingContext2D.prototype.drawImage = function (this: CanvasRenderingContext2D, ...a: any[]) {
      const [image, x, y, w = image.width, h = image.height] = a
      const m = this.getTransform()
      const [left, top, width, height] = [m.a * x + m.e, m.d * y + m.f, m.a * w, m.d * h]
      if (this.canvas.isConnected && a.length <= 5 && width * height > 300_000) {
        const whole = [left, top].every((v) => Math.abs(v - Math.round(v)) < 1e-3)
        seen.push(whole && Math.abs(width - image.width) < 1e-3 && Math.abs(height - image.height) < 1e-3 ? '맞음' : `어긋남 ${[left, top, width - image.width, height - image.height]}`)
      }
      draw.apply(this, a)
    }
  })
  await open(page)
  const draws = () => page.evaluate(() => [...new Set((window as any).bigDraws.splice(0) as string[])])
  await expect(battle(page)).toBeVisible()
  await expect.poll(draws).toEqual(['맞음'])
  await page.getByRole('button', { name: '크게 보기' }).click()
  await page.waitForTimeout(300)
  await draws()
  await expect.poll(draws).toEqual(['맞음'])
})
