/** 켜 둔 동안 화면이 꺼지지 않게 한다. 지원하지 않는 기기에서는 아무 일도 하지 않는다. 푸는 함수를 돌려준다. */
export function keepScreenOn(): () => void {
  let lock: WakeLockSentinel | null = null
  let stopped = false
  // 다른 앱에 다녀오면 풀리므로 돌아올 때마다 다시 건다
  const request = async () => {
    if (stopped || document.hidden || !('wakeLock' in navigator)) return
    try {
      const next = await navigator.wakeLock.request('screen')
      if (stopped) await next.release()
      else lock = next
    } catch {
      // 배터리 절약 상태 등에서는 거절될 수 있다
    }
  }
  request()
  document.addEventListener('visibilitychange', request)
  return () => {
    stopped = true
    document.removeEventListener('visibilitychange', request)
    lock?.release().catch(() => {})
  }
}
