import type { Moment } from '../core/game'

/** 지금 시각. 게임 규칙은 시계를 직접 보지 않고 이 값을 받아 쓴다. */
export const currentMoment = (): Moment => ({ now: Date.now(), tz: new Date().getTimezoneOffset() })
