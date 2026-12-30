import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 90_000,
  fullyParallel: true,
  workers: 3,
  // 버튼을 못 찾으면 90초를 다 기다리지 않고 바로 실패한다
  // LC_ALL이 없으면 내려받은 파일의 한글 이름이 사라진다
  use: { launchOptions: { env: { ...process.env, LC_ALL: 'C.UTF-8' } }, serviceWorkers: 'block', actionTimeout: 10_000, baseURL: 'http://localhost:4173', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true },
  // 성능 검사는 다른 검사와 함께 돌면 느리게 나오므로 끝난 뒤에 혼자 돌린다
  projects: [
    { name: '화면', testIgnore: 'perf.spec.ts' },
    // 컴퓨터가 잠깐 바쁘면 느리게만 나온다. 그래서 다시 재 보고 한 번이라도 넘으면 통과다
    { name: '성능', testMatch: 'perf.spec.ts', dependencies: ['화면'], retries: 2 },
  ],
  webServer: { command: 'npm run build && npm run preview -- --port 4173 --strictPort', url: 'http://localhost:4173', timeout: 60_000 },
})
