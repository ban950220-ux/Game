import type { Page } from '@playwright/test'
import type { GameState, Item } from '../../src/core/state'
import type { ItemKind } from '../../src/data/items'
import { expect, menu, open, readSave, test } from './helpers'

const bag = (...kinds: ItemKind[]): Partial<GameState> => {
  const items = kinds.map((kind, i): Item => ({ uid: `i${i + 1}`, kind, grade: 3 }))
  return { items, nextId: items.length + 1, equipped: { gun: 'i1', scarf: null, toy: null, pad: items.find((i) => i.kind.match(/pad|mat/))?.uid ?? null } }
}

async function openGear(page: Page) {
  await menu(page, '강화')
  await page.getByRole('tab', { name: '장비' }).click()
}

test('남는 전설로 칸을 강화하고, 강화한 칸에는 +1이 보인다', async ({ page }) => {
  await open(page, bag('bone-pistol', 'bone-pistol', 'cool-mat'))
  await openGear(page)
  for (const [slot, name] of [['gun', '뼈다귀 권총'], ['scarf', '비어 있어요'], ['toy', '비어 있어요'], ['pad', '쿨매트']] as const) {
    await expect(page.getByTestId(`slot-${slot}`)).toContainText(name)
  }
  const gun = page.getByTestId('slot-gun')
  await expect(gun).toContainText('공격력 +40%')
  await expect(gun).not.toContainText('+1')
  await expect(page.getByText('이름이 같은 전설이 하나 더 생기면')).toBeVisible()
  await page.getByRole('button', { name: '모두 합치기' }).click()
  await expect(gun).toContainText('+1')
  await expect(gun).toContainText('공격력 +45%')
  await expect(page.getByRole('button', { name: '모두 합치기' })).toBeDisabled()
  const save = await readSave(page)
  expect(save.plus).toEqual({ gun: 1, scarf: 0, toy: 0, pad: 0 })
  expect(save.items.map((i) => i.uid)).toEqual(['i1', 'i3'])
})

test('끼운 칸을 누르면 무엇을 하는 장비인지 보인다', async ({ page }) => {
  await open(page)
  await openGear(page)
  await page.getByTestId('slot-pad').click()
  await expect(page.getByText('웨이브를 넘길 때마다 방어선을 채우고')).toBeVisible()
  await expect(page.getByRole('button', { name: '끼우기' })).toHaveCount(0)
  await page.getByTestId('slot-pad').click()
  await expect(page.getByText('웨이브를 넘길 때마다 방어선을 채우고')).toHaveCount(0)
  await expect(page.getByTestId('slot-toy')).toBeDisabled()
})

/** 메뉴 글자 뒤의 쿠션 색을 모두 재서 글자와의 명암비 가운데 가장 낮은 값을 준다. */
const contrasts = (page: Page) => page.evaluate(() => {
  const canvas = document.querySelector('canvas')!
  const frame = canvas.getBoundingClientRect()
  const k = canvas.width / frame.width
  const light = (rgb: number[]) => {
    const [r, g, b] = rgb.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
  }
  return [...document.querySelectorAll('.cushions button')].map((button) => {
    const range = document.createRange()
    range.selectNode([...button.childNodes].find((n) => n.nodeType === Node.TEXT_NODE)!)
    const box = range.getBoundingClientRect()
    const { color, opacity } = getComputedStyle(button)
    const ink = color.match(/\d+/g)!.map(Number)
    const { data } = canvas.getContext('2d')!.getImageData((box.x - frame.x) * k, (box.y - frame.y) * k, box.width * k, box.height * k)
    let lowest = Infinity
    let sum = 0
    for (let i = 0; i < data.length; i += 4) {
      const back = [data[i]!, data[i + 1]!, data[i + 2]!]
      sum += back[0]! + back[1]! + back[2]!
      const text = light(back.map((v, j) => v * (1 - Number(opacity)) + ink[j]! * Number(opacity)))
      lowest = Math.min(lowest, (light(back) + 0.05) / (text + 0.05))
    }
    return { name: button.textContent!, lowest, sum }
  })
})

test('방석마다 쿠션 무늬가 다르고, 어느 무늬에서도 메뉴 글자가 읽힌다', async ({ page }) => {
  const seen = new Set<string>()
  await open(page, bag('bone-pistol', 'puffy-pad', 'cool-mat', 'pressure-mat'))
  await openGear(page)
  for (const name of ['푹신 방석', '쿨매트', '지압 매트']) {
    if (name !== '푹신 방석') {
      await page.getByRole('button', { name: `전설 ${name}` }).click()
      await page.getByRole('button', { name: '끼우기' }).click()
    }
    await expect(page.getByTestId('slot-pad')).toContainText(name)
    for (const at of ['강화', '팀', '미션', '뽑기'] as const) {
      await menu(page, at)
      await page.waitForTimeout(80)
      const all = await contrasts(page)
      for (const c of all) expect(c.lowest, `${name}, ${at} 메뉴에서 '${c.name}'`).toBeGreaterThanOrEqual(4.5)
      if (at === '강화') seen.add(all.map((c) => c.sum).join())
    }
    await openGear(page)
  }
  expect(seen.size).toBe(3)
})
