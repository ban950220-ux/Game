import { UNITS } from '../../src/data/companions'
import { everyone, expect, friend, open, readSave, strongDog, test } from './helpers'

const four = ['raccoon', 'gorilla', 'turtle', 'vacuum'] as const

for (const width of [360, 430]) {
  test(`동료 10명이 폭 ${width} 화면에 잘리지 않고 들어간다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await open(page, { companions: everyone({ level: 40, star: 5 }), team: [...four] })
    await page.getByRole('button', { name: '팀', exact: true }).click()
    const members = page.locator('[data-testid^=member-]')
    await expect(members).toHaveCount(10)
    const cut = await members.evaluateAll((all) => all.flatMap((m) =>
      [...m.querySelectorAll('b, .stars, .switch')].filter((e) => {
        const [a, b] = [e.getBoundingClientRect(), m.getBoundingClientRect()]
        return a.left < b.left || a.right > b.right
      }).map((e) => `${m.textContent} ${e.className || e.tagName}`)))
    expect(cut).toEqual([])
  })
}

test('새 동료를 확정으로 받을 동료로 고른다', async ({ page }) => {
  await open(page, {})
  await page.getByRole('button', { name: '뽑기', exact: true }).click()
  await page.getByRole('button', { name: '변경' }).click()
  await page.getByRole('dialog').getByRole('button', { name: /로봇청소기/ }).click()
  await expect(page.getByText('로봇청소기')).toBeVisible()
  expect((await readSave(page)).pity.target).toBe('vacuum')
})

test('새 동료 4명이 한 판을 끝까지 하며 새 카드를 쓴다', async ({ page }) => {
  await open(page, {
    dog: strongDog, team: [...four], companions: Object.fromEntries(four.map((id) => [id, friend({ level: 40, star: 5 })])),
    bestStage: 3,
  }, { speed: 20, settings: { autoTeam: false } })
  const used = page.evaluate(() => new Promise<string[]>((resolve) => {
    const seen = new Set<string>()
    const look = () => {
      const b = (window as any).guardDog?.session.battle
      for (const s of b?.skills ?? []) seen.add(s.owner)
      if (b?.status === 'won' || b?.status === 'lost') resolve([...seen])
      else requestAnimationFrame(look)
    }
    look()
  }))
  await page.getByRole('button', { name: '바로 출전' }).click()
  const owners = await used
  expect(owners.filter((o) => o !== 'dog').length, `배운 능력의 주인: ${owners}`).toBeGreaterThan(1)
  expect(owners.every((o) => o in UNITS)).toBe(true)
})
