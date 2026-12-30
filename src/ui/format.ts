const UNITS = [
  [1e12, '조'],
  [1e8, '억'],
  [1e4, '만'],
] as const

/** 9,400 / 1.2만 / 3.4억. 가진 것보다 많아 보이지 않도록 내림한다. */
export function formatNumber(n: number): string {
  for (const [size, name] of UNITS) {
    if (n < size) continue
    const value = n / size
    const shown = value >= 100 ? Math.floor(value) : Math.floor(value * 10 + 1e-6) / 10
    return shown.toLocaleString('ko-KR') + name
  }
  return Math.floor(n).toLocaleString('ko-KR')
}
