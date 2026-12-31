import { dayKey } from '../../src/core/missions'
import { newGame } from '../../src/core/state'
import { expect, menu, open, readSave, setHidden, test } from './helpers'

const pawsOn = '[data-testid=paws] [data-on=true]'

test('산책을 완료하면 발도장과 보석 100개를 받고, 바로 되돌릴 수 있다', async ({ page }) => {
  await open(page)
  await menu(page, '미션')
  const walk = page.getByTestId('mission-walk')
  await walk.getByRole('button', { name: /완료/ }).click()
  await expect(page.locator(pawsOn)).toHaveCount(1)
  await expect(walk).toContainText('적용 중')
  await expect(page.getByTestId('gems')).toHaveText('100')
  await walk.getByRole('button', { name: '되돌리기' }).click()
  await expect(page.locator(pawsOn)).toHaveCount(0)
  await expect(page.getByTestId('gems')).toHaveText('0')
})

test('네 칸을 다 채우면 500개를 받고 더 누를 수 없다', async ({ page }) => {
  await open(page)
  await menu(page, '미션')
  for (const id of ['walk', 'workout', 'read', 'clean']) {
    await page.getByTestId(`mission-${id}`).getByRole('button', { name: /완료/ }).click()
  }
  await expect(page.getByTestId('gems')).toHaveText('500')
  await expect(page.locator(pawsOn)).toHaveCount(4)
  await expect(page.getByTestId('mission-walk').getByRole('button', { name: /한 번 더/ })).toBeHidden()
})

test('나만의 미션을 추가하고 완료하고 지운다', async ({ page }) => {
  await open(page)
  await menu(page, '미션')
  await page.getByRole('button', { name: '나만의 미션 추가' }).click()
  const form = page.getByRole('dialog', { name: '나만의 미션' })
  await expect(form.getByRole('button', { name: '추가하기' })).toBeDisabled()
  await form.getByLabel('이름').fill('물 마시기')
  await form.getByLabel('완료 기준').fill('2리터')
  await form.getByRole('radio', { name: /방어선/ }).click()
  await form.getByRole('button', { name: '추가하기' }).click()
  const row = page.locator('[data-testid^=mission-custom]')
  await expect(row).toContainText('물 마시기')
  await row.getByRole('button', { name: /완료/ }).click()
  await expect(page.getByTestId('gems')).toHaveText('100')
  await expect(row).toContainText('방어선 체력 +20% 적용 중')
  await row.getByRole('button', { name: '지우기' }).click()
  await page.getByRole('dialog').getByRole('button', { name: '지우기' }).click()
  await expect(row).toHaveCount(0)
})

test('나만의 미션을 쓰다가 자리를 비우거나 창 밖에서 손을 떼도 쓴 글이 남는다', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-02T12:00:00') })
  await open(page, { bestStage: 3, lastSeen: Date.parse('2027-01-02T12:00:00') })
  await menu(page, '미션')
  await page.getByRole('button', { name: '나만의 미션 추가' }).click()
  const name = page.getByLabel('이름')
  await name.fill('물 마시기')
  // 글을 끌어서 고르다가 창 밖에서 손을 뗀다
  const box = (await name.boundingBox())!
  await page.mouse.move(box.x + 20, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(5, 5)
  await page.mouse.up()
  await expect(name).toHaveValue('물 마시기')
  await setHidden(page, true)
  await page.clock.fastForward(10 * 60_000)
  await setHidden(page, false)
  await page.clock.runFor(500)
  await expect(name).toHaveValue('물 마시기')
  await page.getByRole('button', { name: '추가하기' }).click()
  // 쉬는 동안 모은 골드는 그다음에 알려 준다
  await expect(page.getByRole('dialog', { name: '쉬는 동안 모은 골드' })).toBeVisible()
})

test('어제 깜빡한 미션은 보석만 받는다', async ({ page }) => {
  await open(page)
  await menu(page, '미션')
  await page.getByRole('tab', { name: '어제' }).click()
  const walk = page.getByTestId('mission-walk')
  await walk.getByRole('button', { name: /완료/ }).click()
  await expect(page.getByTestId('gems')).toHaveText('100')
  await expect(walk).not.toContainText('적용 중')
  await page.getByRole('tab', { name: '오늘' }).click()
  await expect(page.locator(pawsOn)).toHaveCount(0)
})

test('켜 둔 채 새벽 4시를 넘기면 오늘 칸이 비고 방금 기록은 어제로 옮겨진다', async ({ page }) => {
  const night = new Date()
  night.setHours(3, 59, 40, 0)
  await page.clock.install({ time: night })
  await open(page, { lastSeen: night.getTime() })
  await menu(page, '미션')
  await page.getByTestId('mission-walk').getByRole('button', { name: /완료/ }).click()
  await expect(page.locator(pawsOn)).toHaveCount(1)
  await page.clock.runFor(25_000)
  await expect(page.locator(pawsOn)).toHaveCount(0)
  await page.getByRole('tab', { name: '어제' }).click()
  await expect(page.locator(pawsOn)).toHaveCount(1)
  const day = dayKey(night.getTime(), night.getTimezoneOffset())
  expect((await readSave(page)).missions.days).toEqual({ [day]: ['walk'] })
})

test('10번 뜯으면 결과 10개가 보이고 확정까지 남은 횟수가 준다', async ({ page }) => {
  await open(page, { gems: 520 })
  await menu(page, '뽑기')
  await expect(page.getByTestId('pity')).toContainText('50번')
  await page.getByRole('button', { name: /10번 뜯기/ }).click()
  await expect(page.getByTestId('pull')).toHaveCount(10)
  await page.getByRole('dialog').getByRole('button', { name: '확인' }).click()
  await expect(page.getByTestId('pity')).toContainText('40번')
  await expect(page.getByTestId('gems')).toHaveText('20')
  await expect(page.getByRole('button', { name: /^1번 뜯기/ })).toBeDisabled()
  expect((await readSave(page)).gems).toBe(20)
})

test('뜯은 자리에서 이어서 더 뜯으면 새 결과가 보인다', async ({ page }) => {
  await open(page, { gems: 1000 })
  await menu(page, '뽑기')
  await page.getByRole('button', { name: /10번 뜯기/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: /10번 더 뜯기/ }).click()
  await expect(page.getByTestId('gems')).toHaveText('0')
  // 앞 창이 닫히며 늦게 보낸 신호가 새 창까지 닫지 않는지 잠깐 지켜본다
  await page.waitForTimeout(500)
  await expect(page.getByTestId('pull')).toHaveCount(10)
})

test('확률 보기에 네 가지 확률과 아이템 등급 확률이 보인다', async ({ page }) => {
  await open(page)
  await menu(page, '뽑기')
  await page.getByRole('button', { name: '확률 보기' }).click()
  const dialog = page.getByRole('dialog', { name: '확률' })
  for (const text of ['동료 13%', '아이템 35%', '조각 묶음 35%', '골드 묶음 17%', '일반 75%', '희귀 20%', '영웅 5%']) {
    await expect(dialog).toContainText(text)
  }
})

test('확정으로 받을 동료를 바꿀 수 있다', async ({ page }) => {
  await open(page, { gems: 50, pity: { count: 49, target: 'chick' } })
  await menu(page, '뽑기')
  await page.getByRole('button', { name: '변경' }).click()
  await page.getByRole('dialog').getByRole('button', { name: /화분 두더지/ }).click()
  await expect(page.getByTestId('pity')).toContainText('화분 두더지')
  await page.getByRole('button', { name: /^1번 뜯기/ }).click()
  await expect(page.getByTestId('pull')).toContainText('화분 두더지')
  await expect(page.getByTestId('pull')).toContainText('새 친구')
})

test('스카프를 바꿔 끼우면 전투 화면의 강아지도 바뀐다', async ({ page }) => {
  await open(page, {
    items: [{ uid: 'i1', kind: 'bone-pistol', grade: 0 }, { uid: 'i2', kind: 'check-scarf', grade: 2 }],
  })
  const battle = page.getByTestId('battle')
  await expect(battle).toHaveAttribute('data-look', 'dog-idle dog-neck-none dog-gun-bone-pistol')
  await page.getByRole('tab', { name: '장비' }).click()
  await page.getByRole('button', { name: /영웅 체크 스카프/ }).click()
  await page.getByRole('button', { name: '끼우기' }).click()
  await expect(battle).toHaveAttribute('data-look', 'dog-idle dog-neck-check-scarf dog-gun-bone-pistol')
  expect((await readSave(page)).equipped.scarf).toBe('i2')
})

test('같은 것 3개를 합치고 추천 장착을 누르면 가장 좋은 것을 낀다', async ({ page }) => {
  await open(page, {
    items: ['i1', 'i2', 'i3', 'i4'].map((uid) => ({ uid, kind: 'bone-pistol', grade: 0 })), nextId: 5,
  })
  await page.getByRole('tab', { name: '장비' }).click()
  await page.getByRole('button', { name: '모두 합치기' }).click()
  await expect(page.getByRole('button', { name: /희귀 뼈다귀 권총/ })).toBeVisible()
  await page.getByRole('button', { name: '추천 장착' }).click()
  await expect(page.getByTestId('slot-gun')).toContainText('희귀')
  await expect(page.getByRole('button', { name: '모두 합치기' })).toBeDisabled()
})

test('처음 시작하면 환영 택배가 한 번만 나온다', async ({ page }) => {
  await open(page, {}, { fresh: true })
  const welcome = page.getByRole('dialog', { name: '환영 택배가 왔어요' })
  await welcome.getByRole('button', { name: '뜯어 보기' }).click()
  await expect(page.getByTestId('pull')).toHaveCount(10)
  await expect(page.getByTestId('pull').filter({ hasText: '새 친구' }).first()).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: '확인' }).click()
  await page.reload()
  await expect(page.getByTestId('battle')).toBeVisible()
  await expect(welcome).toBeHidden()
  expect((await readSave(page)).welcomed).toBe(true)
})

test('횟수를 채우면 미션 화면에서 선물을 한 번 받고 바로 낀다', async ({ page }) => {
  const { missions } = newGame(Date.now(), 1)
  await open(page, { missions: { ...missions, total: { ...missions.total, walk: 28 }, gifts: { ...missions.gifts, walk: 10 } } })
  await menu(page, '미션')
  const walk = page.getByTestId('mission-walk')
  const gift = page.getByTestId('gift-walk')
  await expect(gift).toContainText('28번. 2번 더 하면 벚꽃 화환')
  await walk.getByRole('button', { name: /완료/ }).click()
  await walk.getByRole('button', { name: /한 번 더/ }).click()
  await gift.getByRole('button', { name: '선물 받기' }).click()
  const dialog = page.getByRole('dialog', { name: '30번을 채운 선물' })
  await expect(dialog).toContainText('영웅 벚꽃 화환')
  await dialog.getByRole('button', { name: '바로 끼우기' }).click()
  await expect(page.getByTestId('battle')).toHaveAttribute('data-look', /dog-neck-blossom-wreath/)
  await expect(gift).toContainText('70번 더 하면 벚꽃 화환, 황금 뼈다귀 총')
  // 되돌렸다가 다시 해도 또 주지 않는다
  await walk.getByRole('button', { name: '되돌리기' }).click()
  await walk.getByRole('button', { name: /한 번 더/ }).click()
  await expect(gift.getByRole('button')).toHaveCount(0)
  const save = await readSave(page)
  expect(save.items.filter((i) => i.kind === 'blossom-wreath')).toHaveLength(1)
  expect(save.missions.gifts.walk).toBe(30)
})

test('나만의 미션은 모두 합쳐 세고, 받을 선물이 있으면 메뉴에 점이 뜬다', async ({ page }) => {
  const { missions } = newGame(Date.now(), 1)
  await open(page, { missions: { ...missions, total: { ...missions.total, custom: 10 } } })
  const cushion = page.getByRole('navigation').getByRole('button', { name: '미션' })
  await expect(cushion.locator('.dot')).toBeVisible()
  await menu(page, '미션')
  await page.getByTestId('gift-custom').getByRole('button', { name: '선물 받기' }).click()
  await page.getByRole('dialog').getByRole('button', { name: '확인' }).click()
  await expect(page.getByTestId('gems')).toHaveText('200')
  await expect(cushion.locator('.dot')).toHaveCount(0)
})
