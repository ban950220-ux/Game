/** 홈 화면 아이콘을 강아지 그림으로 만든다: node tools/icons.mjs */
import { readFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const root = new URL('..', import.meta.url)
const dog = (await readFile(new URL('src/assets/sprites/dog-win-red-scarf.svg', root))).toString('base64')

// 이름: [크기, 강아지 크기(%)]. maskable은 가장자리가 잘릴 수 있어 작게 담는다
const ICONS = { 'icon-192': [192, 122], 'icon-512': [512, 122], 'icon-maskable-512': [512, 100], 'apple-touch-180': [180, 122] }

const browser = await chromium.launch()
for (const [name, [size, zoom]] of Object.entries(ICONS)) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<style>
    body { margin: 0; height: 100vh; overflow: hidden; position: relative; background: #f2b84b;
      background-image: linear-gradient(45deg, transparent 48%, #f7cd7c 48% 52%, transparent 52%),
        linear-gradient(-45deg, transparent 48%, #f7cd7c 48% 52%, transparent 52%); background-size: 25vw 25vw }
    img { position: absolute; width: ${zoom}vw; left: ${(100 - zoom) / 2}vw; top: ${zoom > 110 ? -14 : 1}vw }
  </style><img src="data:image/svg+xml;base64,${dog}">`)
  await page.locator('img').evaluate((img) => img.decode())
  await page.screenshot({ path: new URL(`public/icons/${name}.png`, root).pathname })
}
await browser.close()
