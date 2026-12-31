import type { EnemyKind } from '../../src/core/battle/types'
import { ENEMY } from '../../src/data/balance'
import { expect, open, strongDog, test } from './helpers'

/** 화면에 적이 이만큼 있을 때도 부드러워야 한다. 보통 판에서는 30마리를 넘는 일이 드물다 */
const CROWD = 100

test('CPU를 4배 느리게 해도 적 100마리에서 초당 50장면이 나온다', async ({ page }) => {
  // 거실에는 리모컨 유령의 전파까지 있어 그릴 것이 가장 많다
  await open(page, { dog: strongDog, bestStage: 22 }, { settings: { speed: 2, autoContinue: false } })
  await page.getByRole('button', { name: '바로 출전' }).click()
  await expect.poll(() => page.evaluate(() => window.guardDog!.session.battle.enemies.length)).toBeGreaterThan(0)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const kinds = Object.entries(ENEMY).map(([kind, { radius }]) => ({ kind: kind as EnemyKind, radius }))
  const fps = await page.evaluate(({ crowd, kinds }) => {
    const b = window.guardDog!.session.battle
    // 쓰러지지 않는 적으로 채워서 재는 동안 수가 그대로 있게 한다
    for (const e of b.enemies) e.hp = e.maxHp = e.baseHp = 1e12
    const sample = { ...b.enemies[0]! }
    b.wallHp = b.wallMaxHp = 1e12
    for (let i = b.enemies.length; i < crowd; i++) {
      b.enemies.push({
        ...sample, ...kinds[i % kinds.length]!, element: b.plan.elements[i % b.plan.elements.length]!, id: 100_000 + i,
        x: 50 + (i * 37) % 320, y: 60 + (i * 53) % 280, age: (i % 10) * 3, statuses: [],
      })
    }
    return new Promise<number>((resolve) => {
      const start = performance.now()
      let frames = 0
      requestAnimationFrame(function count(now) {
        frames++
        if (now - start < 5000) requestAnimationFrame(count)
        else resolve((frames * 1000) / (now - start))
      })
    })
  }, { crowd: CROWD, kinds })
  expect(await page.evaluate(() => window.guardDog!.session.battle.enemies.length)).toBeGreaterThanOrEqual(CROWD)
  console.log(`초당 ${fps.toFixed(1)}장면`)
  expect(fps).toBeGreaterThanOrEqual(50)
})
