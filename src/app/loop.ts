import { STEPS_PER_SEC } from '../core/battle/battle'

/** 한 장면에서 따라잡는 최대 칸 수. 화면을 오래 비워도 빨리 감기지 않게 한다. */
const MAX_STEPS_PER_FRAME = 4

export interface Stepper {
  /** 지난 시간(밀리초)만큼 진행해야 할 칸 수. scale은 검사할 때만 쓰는 빨리 감기 배수다. */
  advance(ms: number, speed: number, scale?: number): number
  /** 다음 칸까지 온 정도 (0~1) */
  readonly fraction: number
}

export function createStepper(): Stepper {
  let pending = 0
  return {
    advance(ms, speed, scale = 1) {
      pending += (ms / 1000) * STEPS_PER_SEC * speed * scale
      const due = Math.floor(pending + 1e-9)
      const steps = Math.min(due, MAX_STEPS_PER_FRAME * scale)
      pending = steps < due ? 0 : Math.max(0, pending - due)
      return steps
    },
    get fraction() {
      return pending
    },
  }
}

/** 화면이 보이는 동안 매 장면마다 부른다. 멈추는 함수를 돌려준다. */
export function startLoop(onFrame: (deltaMs: number, now: number) => void): () => void {
  let last = performance.now()
  let id = requestAnimationFrame(function frame(now) {
    onFrame(Math.max(0, now - last), now)
    last = now
    id = requestAnimationFrame(frame)
  })
  return () => cancelAnimationFrame(id)
}
