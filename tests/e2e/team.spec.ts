import { expect, everyone, friend, menu, open, readSave, test } from './helpers'

test('출전 준비에 적의 속성과 다음 메인 보스가 보이고, 5초 뒤 저절로 출전한다', async ({ page }) => {
  await open(page, { bestStage: 6 })
  const prep = page.getByTestId('prep')
  await expect(prep).toContainText('침실 1-7')
  expect(await prep.getByTestId('enemies').getByRole('img').count()).toBeGreaterThanOrEqual(2)
  await expect(prep).toContainText('메인 보스까지 3스테이지')
  await expect(prep.getByRole('img', { name: '불' }).last()).toBeVisible()
  await expect(prep).toBeHidden({ timeout: 7000 })
  await expect(page.getByTestId('battle')).toHaveAttribute('data-phase', 'battle')
})

test('메인 보스 스테이지에서는 보스가 누구인지 알려 준다', async ({ page }) => {
  await open(page, { bestStage: 4 })
  await expect(page.getByTestId('prep')).toContainText('5분만 더')
})

test('팀을 바꾸는 동안에는 출전하지 않고, 바꾼 팀이 나간다', async ({ page }) => {
  await open(page, { companions: everyone(), team: ['cat', 'owl', 'chick', 'worm'] })
  // 자동 편성이 켜져 있어서 처음 팀은 추천 팀이다. 한 명을 빼고 쉬던 동료를 넣는다
  const on = page.locator('[data-testid^=member-]').filter({ has: page.locator('[aria-checked=true]') })
  const ids = () => on.evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.testid!.slice(7)))
  await page.getByRole('button', { name: '팀 바꾸기' }).click()
  await expect(on).toHaveCount(4)
  const [out, ...stay] = await ids()
  const added = ['cat', 'owl', 'chick', 'worm', 'mole', 'sparrow'].find((id) => id !== out && !stay.includes(id))!
  await page.waitForTimeout(6000)
  await expect(page.getByTestId('battle')).toHaveAttribute('data-phase', 'prep')
  const leaving = page.getByTestId(`member-${out}`).getByRole('switch')
  await leaving.click()
  await expect(leaving).toHaveAttribute('aria-checked', 'false')
  await page.getByTestId(`member-${added}`).getByRole('switch').click()
  await page.getByRole('button', { name: '바로 출전' }).click()
  await expect(page.getByTestId('battle')).toHaveAttribute('data-phase', 'battle')
  const save = await readSave(page)
  expect(save.team.toSorted()).toEqual([...stay, added].toSorted())
  expect(save.settings.autoTeam).toBe(false)
})

test('네 명이 차면 더 넣을 수 없다', async ({ page }) => {
  await open(page, { companions: everyone(), team: ['cat', 'owl', 'chick', 'worm'] }, { settings: { autoTeam: false } })
  await menu(page, '팀')
  await expect(page.getByTestId('member-mole').getByRole('switch')).toBeDisabled()
})

test('추천 팀을 누르면 이번 적에게 유리한 팀이 된다', async ({ page }) => {
  await open(page, { companions: { ...everyone({ level: 5 }), mole: friend({ level: 30 }) }, team: ['cat'] }, { settings: { autoTeam: false } })
  await menu(page, '팀')
  await page.getByRole('button', { name: '추천 팀으로' }).click()
  const save = await readSave(page)
  expect(save.team).toHaveLength(4)
  expect(save.team).toContain('mole')
  expect(save.settings.autoTeam).toBe(true)
})

test('동료를 골드로 키우면 스킬이 열린다', async ({ page }) => {
  await open(page, { gold: 1e6, companions: { cat: friend({ level: 9 }), owl: friend() } })
  await menu(page, '팀')
  await page.getByTestId('member-cat').getByRole('button', { name: /길고양이/ }).click()
  const skill = page.getByTestId('skill-cat-10')
  await expect(skill).toHaveAttribute('data-open', 'false')
  await page.getByRole('button', { name: /레벨 올리기/ }).click()
  await expect(skill).toHaveAttribute('data-open', 'true')
})

test('같은 동료로 3성을 만들면 특수 스킬이 켜진다', async ({ page }) => {
  await open(page, { companions: { cat: friend({ star: 2, copies: 1, shards: 13 }), owl: friend() } })
  await menu(page, '팀')
  await page.getByTestId('member-cat').getByRole('button', { name: /길고양이/ }).click()
  const special = page.getByTestId('special')
  await expect(special).toContainText('아홉 목숨')
  await expect(special).toHaveAttribute('data-open', 'false')
  await page.getByRole('button', { name: /3성으로 올리기/ }).click()
  await expect(special).toHaveAttribute('data-open', 'true')
  expect((await readSave(page)).companions.cat).toMatchObject({ star: 3, copies: 0, shards: 3 })
  await expect(page.getByRole('button', { name: /4성으로 올리기/ })).toBeDisabled()
})
