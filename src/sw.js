/* 빌드할 때 vite.config.ts가 VERSION, ENTRIES(첫 화면이 부르는 파일), FILES(나머지까지 모두)를 채워 sw.js로 내보낸다. */
// 같은 서버의 다른 주소에 올린 게임과 섞이지 않게 주소를 이름에 넣는다
const OURS = `guard-dog-${new URL(self.registration.scope).pathname}-`
const CACHE = OURS + VERSION

self.addEventListener('install', (e) => {
  e.waitUntil(install())
})

/** 하나라도 잘못되면 멈춘다. 그러면 쓰던 버전이 그대로 남고, 브라우저가 나중에 다시 받는다. */
async function install() {
  const page = await fetch('./', { cache: 'reload' })
  const html = await page.text()
  // 새 버전을 올리는 도중에는 옛 첫 화면이 올 수 있다. 그대로 두면 없는 파일을 불러서 빈 화면이 된다
  if (!page.ok || !ENTRIES.every((name) => html.includes(name))) throw new Error('첫 화면이 이 버전의 것이 아니다')
  const cache = await caches.open(CACHE)
  await cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))
  await cache.put('./', new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } }))
}

self.addEventListener('activate', (e) => {
  const old = (names) => names.filter((n) => n.startsWith(OURS) && n !== CACHE)
  e.waitUntil(caches.keys().then((names) => Promise.all(old(names).map((n) => caches.delete(n)))))
})

// 하던 판이 끊기지 않게, 새 버전은 게임을 켤 때만 바꿔 끼운다
self.addEventListener('message', (e) => {
  if (e.data === 'use-new-version') self.skipWaiting()
})

self.addEventListener('fetch', (e) => {
  const { method, mode, url } = e.request
  if (method !== 'GET' || !url.startsWith(self.registration.scope)) return
  // 이어하기 기록은 받아 두지 않는다
  if (new URL(url).pathname.startsWith('/api/')) return
  const key = mode === 'navigate' ? self.registration.scope : e.request
  // 서버가 Vary를 붙이면 받아 둔 것과 다른 요청으로 보고 못 찾는다. 우리 파일은 요청에 따라 달라지지 않으니 무시한다
  e.respondWith(caches.open(CACHE).then((c) => c.match(key, { ignoreVary: true })).then((hit) => hit ?? fetch(e.request)))
})
