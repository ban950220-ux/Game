/* 빌드할 때 vite.config.ts가 VERSION과 FILES를 채워 sw.js로 내보낸다. */
const CACHE = `guard-dog-${VERSION}`

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))))
})

self.addEventListener('activate', (e) => {
  const old = (names) => names.filter((n) => n.startsWith('guard-dog-') && n !== CACHE)
  e.waitUntil(caches.keys().then((names) => Promise.all(old(names).map((n) => caches.delete(n)))))
})

// 하던 판이 끊기지 않게, 새 버전은 게임을 켤 때만 바꿔 끼운다
self.addEventListener('message', (e) => {
  if (e.data === 'use-new-version') self.skipWaiting()
})

self.addEventListener('fetch', (e) => {
  const { method, mode, url } = e.request
  if (method !== 'GET' || !url.startsWith(self.registration.scope)) return
  const key = mode === 'navigate' ? self.registration.scope : e.request
  // 서버가 Vary를 붙이면 받아 둔 것과 다른 요청으로 보고 못 찾는다. 우리 파일은 요청에 따라 달라지지 않으니 무시한다
  e.respondWith(caches.open(CACHE).then((c) => c.match(key, { ignoreVary: true })).then((hit) => hit ?? fetch(e.request)))
})
