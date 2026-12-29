export interface Rng {
  next(): number
  int(n: number): number
  pick<T>(items: readonly T[]): T
  weighted<T>(items: readonly (readonly [T, number])[]): T
  /** 저장했다가 다시 넣으면 같은 수열이 이어진다. */
  state: number
}

/** 시드가 같으면 항상 같은 수열을 내는 난수 (mulberry32). */
export function createRng(seed: number): Rng {
  const rng: Rng = {
    state: seed >>> 0,
    next() {
      rng.state = (rng.state + 0x6d2b79f5) >>> 0
      let t = rng.state
      t = Math.imul(t ^ (t >>> 15), t | 1)
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    },
    int: (n) => Math.floor(rng.next() * n),
    pick(items) {
      if (items.length === 0) throw new Error('빈 목록에서 고를 수 없다')
      return items[rng.int(items.length)]!
    },
    weighted(items) {
      const total = items.reduce((sum, [, w]) => sum + w, 0)
      if (total <= 0) throw new Error('가중치 합이 0이다')
      let roll = rng.next() * total
      for (const [item, w] of items) {
        roll -= w
        if (w > 0 && roll < 0) return item
      }
      return items.findLast(([, w]) => w > 0)![0]
    },
  }
  return rng
}
