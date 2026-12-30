/** 한 번 연 뒤에는 인터넷 없이도 열리게 한다. 새 버전이 받아져 있으면 켤 때 바로 바꾼다. */
export async function workOffline(): Promise<void> {
  if (!import.meta.env.PROD || import.meta.env.MODE === 'single' || !('serviceWorker' in navigator)) return
  // 홈 화면에 추가해 쓰는 기록은 저장 공간이 모자라도 지워지지 않게 부탁한다
  if (matchMedia('(display-mode: standalone)').matches) navigator.storage?.persist?.().catch(() => {})
  try {
    const registration = await navigator.serviceWorker.register('./sw.js')
    const { waiting } = registration
    // 며칠씩 켜 두어도 새 버전을 미리 받아 두게, 돌아올 때마다 확인한다
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) registration.update().catch(() => {})
    })
    if (!waiting || !navigator.serviceWorker.controller) return
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true })
    waiting.postMessage('use-new-version')
  } catch {
    // 등록하지 못해도 인터넷이 있으면 그대로 할 수 있다
  }
}
