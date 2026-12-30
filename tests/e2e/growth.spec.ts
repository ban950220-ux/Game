import { goldForHours, idleGold } from '../../src/core/economy'
import { IDLE } from '../../src/data/balance'
import { newGame } from '../../src/core/state'
import { expect, KEY, open, readSave, setHidden, test } from './helpers'

const HOUR = 3_600_000

test('강화를 누르면 골드가 줄고 숫자가 오르며, 새로고침해도 그대로다', async ({ page }) => {
  await open(page, { gold: 1000 })
  const row = page.getByTestId('upgrade-attack')
  await expect(row).toContainText('Lv.1')
  await row.getByRole('button').click()
  await expect(row).toContainText('Lv.2')
  const save = await readSave(page)
  expect(save.dog.attack).toBe(2)
  expect(save.gold).toBeLessThan(1000)
  await page.reload()
  await expect(page.getByTestId('upgrade-attack')).toContainText('Lv.2')
})

test('모두 강화는 살 수 있는 만큼 올리고, 골드가 모자라면 눌리지 않는다', async ({ page }) => {
  await open(page, { gold: 300 })
  const all = page.getByRole('button', { name: '모두 강화' })
  await all.click()
  await expect(all).toBeDisabled()
  const save = await readSave(page)
  expect(save.dog.attack).toBeGreaterThan(1)
  expect(save.companions.cat!.level).toBeGreaterThan(1)
})

test('8시간 뒤에 다시 열면 그동안의 골드를 한 번에 받는다', async ({ page }) => {
  const now = Date.now()
  await page.clock.install({ time: now })
  await open(page, { bestStage: 6, lastSeen: now - 8 * HOUR })
  const dialog = page.getByRole('dialog', { name: '쉬는 동안 모은 골드' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: '받기' }).click()
  await expect(dialog).toBeHidden()
  const { gold } = await readSave(page)
  const expected = idleGold({ bestStage: 6, from: now - 8 * HOUR, to: now, bonusUntil: 0, bonus: 0 })
  expect(gold).toBeGreaterThanOrEqual(expected)
  expect(gold).toBeLessThan(expected * 1.001)
})

test('전투 중에 화면을 껐다 10분 뒤에 켜면 전투는 이어지고 골드 창은 한 번만 뜬다', async ({ page }) => {
  await page.clock.install()
  await open(page, { bestStage: 6 }, { settings: { autoCard: false } })
  await page.getByRole('button', { name: '바로 출전' }).click()
  const battle = page.getByTestId('battle')
  await expect.poll(async () => Number(await battle.getAttribute('data-time'))).toBeGreaterThan(1)
  await setHidden(page, true)
  const before = Number(await battle.getAttribute('data-time'))
  await page.clock.fastForward(10 * 60_000)
  await setHidden(page, false)
  const dialog = page.getByRole('dialog', { name: '쉬는 동안 모은 골드' })
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('10분')
  expect(Number(await battle.getAttribute('data-time')) - before).toBeLessThan(2)
  await dialog.getByRole('button', { name: '받기' }).click()
  await page.waitForTimeout(1500)
  await expect(dialog).toBeHidden()
  await expect(battle).toHaveAttribute('data-phase', 'battle')
})

test('켜 두면 골드가 조금씩 쌓인다', async ({ page }) => {
  await open(page, { bestStage: 6 })
  await expect.poll(async () => Number(await page.getByTestId('gold').textContent())).toBeGreaterThan(3)
})

test('연속 도전을 켜면 진 뒤에 저절로 강화하고 다시 도전한다', async ({ page }) => {
  // 결과 화면은 3초만 뜬다. 너무 빨리 감으면 첫 결과를 놓치고 몇 판 뒤를 보게 된다
  await open(page, { bestStage: 60, gold: 5000 }, { speed: 2 })
  await expect(page.getByTestId('result')).toContainText('강화', { timeout: 60_000 })
  expect((await readSave(page)).dog.attack).toBeGreaterThan(1)
  await expect(page.getByTestId('battle')).toHaveAttribute('data-phase', 'battle', { timeout: 30_000 })
  expect((await readSave(page)).bestStage).toBe(60)
})

test('전투를 누르면 크게 보이고, 다시 누르면 돌아온다', async ({ page }) => {
  await open(page)
  const battle = page.getByTestId('battle')
  const height = async () => (await battle.boundingBox())!.height
  const small = await height()
  await battle.click({ position: { x: 195, y: small * 0.72 } })
  expect(await height()).toBe(844)
  await expect(page.getByTestId('upgrade-attack')).toBeHidden()
  await battle.click({ position: { x: 195, y: 560 } })
  expect(await height()).toBe(small)
  await page.getByRole('button', { name: '크게 보기' }).click()
  await page.getByRole('navigation').getByRole('button', { name: '팀' }).click()
  expect(await height()).toBe(small)
  await expect(page.getByRole('heading', { name: '출전할 동료' })).toBeVisible()
})

test('배속과 설정을 바꾸면 저장된다', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: /1배속/ }).click()
  await page.getByRole('button', { name: '설정' }).click()
  const dialog = page.getByRole('dialog', { name: '설정' })
  await dialog.getByRole('switch', { name: '연속 도전' }).click()
  await dialog.getByRole('radio', { name: '방어' }).click()
  await dialog.getByRole('button', { name: '닫기' }).click()
  expect((await readSave(page)).settings).toMatchObject({ speed: 2, autoContinue: false, cardStyle: 'defense' })
})

test('기록이 깨져 있으면 알리고, 깨진 기록은 남겨 둔다', async ({ page }) => {
  await page.addInitScript((key) => {
    if (!sessionStorage.getItem('once')) localStorage.setItem(key, '{oops')
    sessionStorage.setItem('once', '1')
  }, KEY)
  await open(page, {}, { fresh: true })
  await expect(page.getByRole('dialog', { name: '기록을 읽지 못했어요' })).toBeVisible()
  const kept = await page.evaluate(() => Object.entries(localStorage).filter(([k]) => k.startsWith('guard-dog-broken')))
  expect(kept).toHaveLength(1)
  expect(kept[0]![1]).toBe('{oops')
})

test('더 새로운 기록이면 건드리지 않고 새로고침을 안내한다', async ({ page }) => {
  const raw = JSON.stringify({ ...newGame(0, 1), version: 99 })
  await page.addInitScript(([key, raw]) => localStorage.setItem(key!, raw!), [KEY, raw])
  await open(page, {}, { fresh: true })
  await expect(page.getByText('새 버전')).toBeVisible()
  expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe(raw)
})

test('다른 창에서 열면 먼저 연 창은 멈추고 알려 준다', async ({ page, context }) => {
  await open(page)
  const other = await context.newPage()
  await other.goto('/?seed=1')
  await expect(page.getByText('다른 창에서')).toBeVisible()
  await expect(other.getByTestId('battle')).toBeVisible()
})

test('보석으로 방치 몇 시간치를 바로 받는다', async ({ page }) => {
  await open(page, { gems: 150, bestStage: 3 })
  await page.getByRole('navigation').getByRole('button', { name: '뽑기' }).click()
  await page.getByRole('button', { name: /방치 \d+시간치 받기/ }).click()
  const save = await readSave(page)
  expect(save.gems).toBe(50)
  expect(save.gold).toBeGreaterThanOrEqual(goldForHours(save, IDLE.buyHours))
  await expect(page.getByRole('button', { name: /방치 \d+시간치 받기/ })).toBeDisabled()
})
