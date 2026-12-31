import type { Page } from '@playwright/test'
import { newCompanion, newGame, type CompanionState, type GameState, type Settings } from '../../src/core/state'
import { COMPANION_IDS } from '../../src/core/types'
import { JOINS } from '../../src/data/companions'

export { expect, test } from '@playwright/test'

export const KEY = 'guard-dog'

export const friend = (over: Partial<CompanionState> = {}): CompanionState => ({ ...newCompanion(), ...over })
export const everyone = (over: Partial<CompanionState> = {}) => Object.fromEntries(COMPANION_IDS.map((id) => [id, friend(over)]))
export const strongDog = { attack: 60, speed: 40, crit: 30, wall: 60 }

interface Options {
  settings?: Partial<Settings>
  /** 빨리 감기 배수 */
  speed?: number
  seed?: number
  /** 저장을 넣지 않고 처음 켠 것처럼 시작한다 */
  fresh?: boolean
  /** 이어하기를 권하는 창도 띄운다 */
  offer?: boolean
  /** 새 동료를 만나는 창도 띄운다. 아니면 이미 만나 인사한 것으로 한다 */
  meet?: boolean
}

/** 원하는 기록에서 게임을 연다. 환영 택배는 이미 뜯은 것으로 한다. */
export async function open(page: Page, over: Partial<GameState> = {}, { settings, speed = 1, seed = 1, fresh, offer, meet }: Options = {}) {
  page.on('pageerror', (e) => { throw e })
  if (!offer) await page.addInitScript(() => localStorage.setItem('guard-dog-cloud-offered', '1'))
  if (!fresh) {
    const base = newGame(Date.now(), 1)
    const state = { ...base, welcomed: true, ...over, settings: { ...base.settings, ...settings } }
    if (!meet) {
      const known = JOINS.filter((j) => j.after <= state.bestStage).map((j) => [j.id, friend()])
      state.companions = { ...Object.fromEntries(known), ...state.companions }
    }
    await page.addInitScript(([key, raw]) => {
      if (!localStorage.getItem(key!)) localStorage.setItem(key!, raw!)
    }, [KEY, JSON.stringify(state)])
  }
  await page.goto(`/?seed=${seed}&speed=${speed}`)
}

export const readSave = (page: Page): Promise<GameState> =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), KEY)

export const menu = (page: Page, name: '강화' | '팀' | '미션' | '뽑기') =>
  page.getByRole('navigation').getByRole('button', { name }).click()

/** 화면을 껐다 켠 것처럼 한다. */
export const setHidden = (page: Page, hidden: boolean) =>
  page.evaluate((hidden) => {
    Object.defineProperty(document, 'hidden', { value: hidden, configurable: true })
    Object.defineProperty(document, 'visibilityState', { value: hidden ? 'hidden' : 'visible', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)
