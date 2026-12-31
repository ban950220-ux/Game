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

/** 이름을 따옴표로 묶고 을, 를을 맞춰 붙인다. 한글로 끝나는 이름만 쓴다. */
export function withObject(name: string): string {
  const hasFinal = (name.charCodeAt(name.length - 1) - 0xac00) % 28 > 0
  return `‘${name}’${hasFinal ? '을' : '를'}`
}

/** 방금 / 3분 전 / 2시간 전 / 5일 전 */
export function ago(ms: number): string {
  const minutes = Math.floor(ms / 60_000)
  if (minutes < 1) return '방금'
  if (minutes < 60) return `${minutes}분 전`
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}시간 전`
  return `${Math.floor(minutes / (24 * 60))}일 전`
}
