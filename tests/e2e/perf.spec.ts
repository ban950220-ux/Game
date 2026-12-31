import { ENEMY, PLACE_STAGES } from '../../src/data/balance'
import { PLACE_IDS, PLACES } from '../../src/data/places'
import { expect, open, strongDog, test } from './helpers'

/** 화면에 적이 이만큼 있을 때도 부드러워야 한다. 보통 판에서는 30마리를 넘는 일이 드물다 */
const CROWD = 100

// 함께 돌면 서로 느려지므로 차례로 잰다
test.describe.configure({ mode: 'default' })

// 효과가 많은 세 곳에서 잰다: 거실은 유령의 전파, 서재는 책이 채우는 원, 현관은 큰 우산과 화난 신발
for (const id of ['living', 'study', 'entry'] as const) {
  const { name, enemies } = PLACES[id]
  test(`${name}: CPU를 4배 느리게 해도 적 100마리에서 초당 50장면이 나온다`, async ({ page }) => {
    await open(page, { dog: strongDog, bestStage: PLACE_IDS.indexOf(id) * PLACE_STAGES + 2 }, { settings: { speed: 2, autoContinue: false } })
    await page.getByRole('button', { name: '바로 출전' }).click()
    await expect.poll(() => page.evaluate(() => window.guardDog!.session.battle.enemies.length)).toBeGreaterThan(0)
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    const kinds = enemies.map((kind) => ({ kind, radius: ENEMY[kind].radius }))
    const fps = await page.evaluate(({ crowd, kinds }) => {
      const b = window.guardDog!.session.battle
      // 쓰러지지 않는 적으로 채워서 재는 동안 수가 그대로 있게 한다
      for (const e of b.enemies) e.hp = e.maxHp = e.baseHp = 1e12
      const sample = { ...b.enemies[0]! }
      b.wallHp = b.wallMaxHp = 1e12
      for (let i = b.enemies.length; i < crowd; i++) {
        b.enemies.push({
          ...sample, ...kinds[i % kinds.length]!, element: b.plan.elements[i % b.plan.elements.length]!, id: 100_000 + i,
          x: 50 + (i * 37) % 320, y: 60 + (i * 53) % 280, age: (i % 10) * 3, statuses: [], angry: i % 8 === 0, blocks: 1e9,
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
    console.log(`${name} 초당 ${fps.toFixed(1)}장면`)
    expect(fps).toBeGreaterThanOrEqual(50)
  })
}
