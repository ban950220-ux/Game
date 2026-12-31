import type { Session } from './session'
import type { Store } from './store'

const params = new URLSearchParams(location.search)

/** 검사할 때 쓰는 주소 값: ?speed=20 은 빨리 감는다. */
export const FAST = Math.min(50, Math.max(1, Number(params.get('speed')) || 1))

/** 판마다 새로 받는 난수 씨앗. ?seed=1 이면 1, 2, 3...으로 정해진다. */
export function seedSource(): () => number {
  if (!params.has('seed')) return () => Math.floor(Math.random() * 2 ** 32)
  let next = Number(params.get('seed')) || 0
  return () => next++
}

declare global {
  interface Window {
    /** 주소에 seed를 붙였을 때만 있다. 화면 검사가 전투를 들여다볼 때 쓴다 */
    guardDog?: { session: Session; store: Store }
  }
}

export function exposeForTests(session: Session, store: Store): void {
  if (params.has('seed')) window.guardDog = { session, store }
}
