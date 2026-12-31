import { UNITS } from '../../src/data/companions'
import { everyone, expect, friend, open, readSave, strongDog, test } from './helpers'

const four = ['raccoon', 'gorilla', 'turtle', 'vacuum'] as const
const newest = ['fox', 'parrot', 'hedgehog', 'squirrel', 'duck'] as const

for (const width of [360, 430]) {
  test(`동료 15명이 폭 ${width} 화면에 잘리지 않고 들어간다`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await open(page, { companions: everyone({ level: 40, star: 5 }), team: [...four] })
    await page.getByRole('button', { name: '팀', exact: true }).click()
    const members = page.locator('[data-testid^=member-]')
    await expect(members).toHaveCount(15)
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

test('새 동료를 만나면 만난 순서대로 한 번씩 인사한다', async ({ page }) => {
  await open(page, { bestStage: 40, team: ['cat', 'owl'], companions: { cat: friend({ level: 30 }), owl: friend({ level: 28 }) } }, { meet: true })
  const dialog = page.getByRole('dialog')
  for (const [name, mate, button] of [['모닥불 여우', '두더지', '다음 친구 만나기'], ['라디오 앵무새', '참새', '다음 친구 만나기'], ['선인장 고슴도치', '고양이', '반가워요']]) {
    await expect(dialog).toContainText(name!)
    await expect(dialog).toContainText('Lv.28')
    await expect(dialog).toContainText(mate!)
    await dialog.getByRole('button', { name: button }).click()
  }
  await expect(dialog).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('button', { name: '바로 출전' })).toBeVisible()
  await expect(dialog).toHaveCount(0)
  const save = await readSave(page)
  expect(save.greet).toEqual([])
  expect(save.companions.fox!.level).toBe(28)
})

test('인사 창이 떠 있어도 전투는 이어진다. 켜 두고 자리를 비웠을 때 멈춰 있지 않게', async ({ page }) => {
  await open(page, { bestStage: 30, team: ['cat'], companions: { cat: friend({ level: 30 }) } }, { meet: true })
  const dialog = page.getByRole('dialog', { name: '새 친구가 찾아왔어요' })
  await expect(dialog).toBeVisible()
  await page.waitForFunction(() => window.guardDog!.session.phase === 'battle' && window.guardDog!.session.battle.time > 1, null, { timeout: 15_000 })
  await expect(dialog).toBeVisible()
})

test('아직 만나지 못한 동료는 그림자로 보이고 뽑기에는 나오지 않는다', async ({ page }) => {
  await open(page, { bestStage: 35 })
  await page.getByRole('button', { name: '팀', exact: true }).click()
  await expect(page.getByTestId('member-fox')).toContainText('모닥불 여우')
  await expect(page.getByTestId('member-hedgehog')).toHaveText('서재에서 만나요')
  await expect(page.getByTestId('member-duck')).toHaveText('현관에서 만나요')
  await page.getByRole('button', { name: '뽑기', exact: true }).click()
  await page.getByRole('button', { name: '변경' }).click()
  await expect(page.getByRole('dialog').getByRole('button', { name: /라디오 앵무새/ })).toBeVisible()
  await expect(page.getByRole('dialog').getByRole('button', { name: /고슴도치|다람쥐|오리/ })).toHaveCount(0)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: '확률' }).click()
  await expect(page.getByRole('dialog')).toContainText('지금 나올 수 있는 동료 12명')
})

for (const team of [four, newest.slice(0, 4), ['duck', 'squirrel', 'vacuum', 'turtle'] as const]) test(`${team.map((id) => UNITS[id].name).join(', ')}가 한 판을 끝까지 하며 카드를 쓴다`, async ({ page }) => {
  await open(page, {
    dog: strongDog, team: [...team], companions: Object.fromEntries(team.map((id) => [id, friend({ level: 40, star: 5 })])),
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
