import type { Page } from '@playwright/test'
import { expect, open, readSave, strongDog, test } from './helpers'

/** 스피커 대신 소리를 만든 횟수를 센다 */
const countSounds = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { sounds: number }
    w.sounds = 0
    const start = AudioScheduledSourceNode.prototype.start
    AudioScheduledSourceNode.prototype.start = function (...args) {
      w.sounds++
      return start.apply(this, args)
    }
  })
const sounds = (page: Page) => page.evaluate(() => (window as unknown as { sounds: number }).sounds)

test('소리는 처음에 켜져 있고, 싸우면 소리가 난다', async ({ page }) => {
  await countSounds(page)
  await open(page, { dog: strongDog }, { speed: 4 })
  await page.getByRole('button', { name: '바로 출전' }).click()
  await expect.poll(() => sounds(page)).toBeGreaterThan(5)
})

test('소리를 끄면 아무 소리도 나지 않고, 끈 것이 저장된다', async ({ page }) => {
  await countSounds(page)
  await open(page, { dog: strongDog }, { settings: { sound: false }, speed: 4 })
  await page.getByRole('button', { name: '바로 출전' }).click()
  await expect.poll(async () => Number(await page.getByTestId('battle').getAttribute('data-time'))).toBeGreaterThan(8)
  expect(await sounds(page)).toBe(0)
  await page.getByRole('button', { name: '설정' }).click()
  await page.getByRole('switch', { name: '소리' }).click()
  expect((await readSave(page)).settings.sound).toBe(true)
})
