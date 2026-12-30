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
