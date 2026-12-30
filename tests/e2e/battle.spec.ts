import { expect, test, type Page } from '@playwright/test'

const card = (page: Page) => page.getByTestId('card')
const result = (page: Page) => page.getByTestId('result')

test.beforeEach(({ page }) => {
  page.on('pageerror', (e) => { throw e })
})

test('카드를 직접 고르며 한 판을 끝까지 진행한다', async ({ page }) => {
  await page.goto('/?seed=1&speed=20')
  await page.getByRole('switch', { name: '자동 선택' }).click()
  let picks = 0
  while (true) {
    await expect(card(page).first().or(result(page))).toBeVisible({ timeout: 30_000 })
    if (await result(page).isVisible()) break
    await expect(card(page)).toHaveCount(3)
    await card(page).first().click()
    picks++
  }
  expect(picks).toBeGreaterThanOrEqual(5)
})

test('자동 선택을 켜 두면 손대지 않아도 끝까지 간다', async ({ page }) => {
  await page.goto('/?seed=2&speed=20')
  await expect(result(page)).toBeVisible({ timeout: 60_000 })
})

test('자동 선택을 끄면 고를 때까지 전투가 멈춘다', async ({ page }) => {
  await page.goto('/?seed=1&speed=8')
  await page.getByRole('switch', { name: '자동 선택' }).click()
  await expect(card(page)).toHaveCount(3, { timeout: 30_000 })
  const time = await page.getByTestId('battle').getAttribute('data-time')
  await page.waitForTimeout(1500)
  await expect(card(page)).toHaveCount(3)
  expect(await page.getByTestId('battle').getAttribute('data-time')).toBe(time)
})

test('다시 뽑기는 2번까지 쓸 수 있다', async ({ page }) => {
  await page.goto('/?seed=1&speed=8')
  await page.getByRole('switch', { name: '자동 선택' }).click()
  await expect(card(page)).toHaveCount(3, { timeout: 30_000 })
  const names = () => card(page).allTextContents()
  const reroll = page.getByRole('button', { name: /다시 뽑기/ })
  const first = await names()
  await reroll.click()
  await expect.poll(names).not.toEqual(first)
  await reroll.click()
  await expect(reroll).toBeDisabled()
})

test('끝나면 다시 시작할 수 있다', async ({ page }) => {
  await page.goto('/?seed=2&speed=20')
  await expect(result(page)).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: '한 판 더' }).click()
  await expect(result(page)).toBeHidden()
  await expect(page.getByTestId('wave')).toContainText('웨이브 1')
})

test('같은 시드로 두 번 하면 결과가 같다', async ({ page }) => {
  const play = async () => {
    await page.goto('/?seed=5&speed=20')
    await expect(result(page)).toBeVisible({ timeout: 60_000 })
    const battle = page.getByTestId('battle')
    return [await battle.getAttribute('data-time'), await page.getByTestId('wall').textContent(), await result(page).textContent()]
  }
  expect(await play()).toEqual(await play())
})

for (const [name, width, height] of [['작은 폰', 360, 640], ['큰 폰', 430, 932], ['컴퓨터', 1280, 800]] as const) {
  test(`${name}에서 넘치거나 잘리지 않는다`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.goto('/?seed=1&speed=8')
    await page.getByRole('switch', { name: '자동 선택' }).click()
    await expect(card(page)).toHaveCount(3, { timeout: 30_000 })
    const overflow = await page.evaluate(() => {
      const d = document.documentElement
      return { x: d.scrollWidth - d.clientWidth, y: d.scrollHeight - d.clientHeight }
    })
    expect(overflow).toEqual({ x: 0, y: 0 })
    for (const c of await card(page).all()) await expect(c).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: /다시 뽑기/ })).toBeInViewport({ ratio: 1 })
  })
}
