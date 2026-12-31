import { everyone, expect, open, readSave, test } from './helpers'

const strong = { dog: { attack: 90, speed: 40, crit: 30, wall: 90 }, companions: everyone({ level: 90 }), team: ['chick', 'cat', 'owl', 'mole'] as const }

for (const { stage, name, place, foes } of [
  { stage: 11, name: '주방 2-1', place: 'kitchen', foes: ['설거지 탑', '배달 봉투'] },
  { stage: 21, name: '거실 3-1', place: 'living', foes: ['소파 감자', '리모컨 유령'] },
  { stage: 31, name: '서재 4-1', place: 'study', foes: ['구겨진 종이공', '졸린 책'] },
  { stage: 41, name: '현관 5-1', place: 'entry', foes: ['짝 잃은 신발', '고집 센 우산'] },
]) {
  test(`${name}: 새 적을 소개하고, 한 판을 끝까지 한다`, async ({ page }) => {
    await open(page, { ...strong, team: [...strong.team], bestStage: stage - 1 }, { speed: 20, settings: { autoContinue: false } })
    const prep = page.getByTestId('prep')
    await expect(prep).toContainText(name)
    for (const foe of foes) await expect(prep.getByRole('list', { name: '새로 만나는 적' })).toContainText(foe)
    await expect(page.getByTestId('battle')).toHaveAttribute('data-place', place)
    await expect(page.getByRole('button', { name: '바로 출전' })).toBeInViewport({ ratio: 1 })
    await page.getByRole('button', { name: '바로 출전' }).click()
    await expect(page.getByTestId('result')).toContainText(`${name} 통과`, { timeout: 60_000 })
    expect((await readSave(page)).bestStage).toBe(stage)
  })
}

test('두 번째 스테이지부터는 적 소개 없이 바로 준비한다', async ({ page }) => {
  await open(page, { bestStage: 11 })
  await expect(page.getByTestId('prep')).toContainText('주방 2-2')
  await expect(page.getByRole('list', { name: '새로 만나는 적' })).toHaveCount(0)
})

test('주방의 보스를 미리 알려 주고, 10웨이브에 만난다', async ({ page }) => {
  await open(page, { ...strong, team: [...strong.team], bestStage: 14 }, { speed: 20, settings: { autoContinue: false } })
  await expect(page.getByTestId('prep')).toContainText('이따 할게')
  await page.getByRole('button', { name: '바로 출전' }).click()
  // 빨리 감으면 보스가 금방 쓰러지므로 장면마다 확인한다
  await page.waitForFunction(() => window.guardDog!.session.battle.enemies.some((e) => e.boss === 'do-it-later'), null, { timeout: 60_000 })
})

test('마지막 보스를 처음 이기면 산책 가는 장면이 한 번만 나온다', async ({ page }) => {
  await open(page, { ...strong, dog: { attack: 130, speed: 40, crit: 30, wall: 130 }, companions: everyone({ level: 130 }), team: [...strong.team], bestStage: 49 }, { speed: 20, settings: { autoContinue: false } })
  await expect(page.getByTestId('prep')).toContainText('만사귀찮 대왕')
  await page.getByRole('button', { name: '바로 출전' }).click()
  const walk = page.getByRole('dialog', { name: '집을 다 지켰어요!' })
  await expect(walk).toContainText('이제 산책 가요!', { timeout: 60_000 })
  await expect(walk.getByRole('button', { name: '산책 가기' })).toBeInViewport({ ratio: 1 })
  await walk.getByRole('button', { name: '산책 가기' }).click()
  await expect(walk).toHaveCount(0)
  await expect(page.getByTestId('result')).toContainText('현관 5-10 통과')
  await page.reload()
  // 한 바퀴를 돌면 침실로 돌아온다
  await expect(page.getByTestId('prep')).toContainText('침실 어려움 1-1')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect((await readSave(page)).walk).toBe('done')
})
