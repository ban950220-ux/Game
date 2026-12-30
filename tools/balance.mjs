/**
 * 성장 속도를 모의 플레이로 잰다: npm run balance -- [날짜] [사람 수]
 * 목표를 벗어나면 실패로 끝난다. 숫자를 바꿨다면 docs/balance.md의 표도 고친다.
 */
import { mkdtemp, rm } from 'node:fs/promises'
import { availableParallelism } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'

const MINUTES_PER_DAY = 60
const MODES = {
  none: { name: '미션 안 함', missionsPerDay: 0 },
  gacha: { name: '4칸, 뽑기', missionsPerDay: 4, spend: 'gacha' },
  idle: { name: '4칸, 방치 구매', missionsPerDay: 4, spend: 'idle' },
}

if (isMainThread) await main()
else await work()

async function main() {
  const [days = 14, people = 15] = process.argv.slice(2).map(Number)
  const { build } = await import('vite')
  const root = fileURLToPath(new URL('..', import.meta.url))
  const outDir = await mkdtemp(join(root, 'node_modules/.balance-'))
  try {
    await build({
      root, configFile: false, logLevel: 'error',
      build: { ssr: 'src/sim/simulate.ts', outDir, rollupOptions: { output: { entryFileNames: 'simulate.mjs' } } },
    })
    const jobs = Object.keys(MODES).flatMap((mode) => Array.from({ length: people }, (_, i) => ({ mode, seed: i + 1, days })))
    const results = await runAll(jobs, join(outDir, 'simulate.mjs'))
    report(results, days, people)
  } finally {
    await rm(outDir, { recursive: true })
  }
}

/** 코어 하나는 남겨 두고 나눠 돌린다. */
async function runAll(jobs, module) {
  const results = []
  const size = Math.max(1, availableParallelism() - 1)
  await Promise.all(Array.from({ length: size }, () => new Promise((resolve, reject) => {
    const worker = new Worker(fileURLToPath(import.meta.url), { workerData: module })
    const next = () => {
      const job = jobs.shift()
      if (job) worker.postMessage(job)
      else worker.terminate().then(resolve)
    }
    worker.on('error', reject)
    worker.on('message', (result) => { if (result) results.push(result); next() })
  })))
  return results
}

async function work() {
  const { simulateDays } = await import(pathToFileURL(workerData).href)
  parentPort.on('message', ({ mode, seed, days }) => {
    const { missionsPerDay, spend } = MODES[mode]
    const { days: log, wonMinutes } = simulateDays({ days, missionsPerDay, minutesPerDay: MINUTES_PER_DAY, seed, spend })
    parentPort.postMessage({ mode, log, wonMinutes })
  })
  parentPort.postMessage(null)
}

function report(results, days, people) {
  const of = (mode) => results.filter((r) => r.mode === mode)
  const stageAt = (mode, day) => median(of(mode).map((r) => r.log[day - 1].bestStage))
  const perDay = (mode) => stageAt(mode, days) / days
  const stuck = (mode) => median(of(mode).map((r) => r.log.at(-1).longestStuckHours))
  const long = of('none').filter((r) => Math.round(r.log.at(-1).longestStuckHours) > 24).length
  const marks = [1, 2, 3, 5, 7, 10, 14, 21, 30, 45, 60].filter((d) => d <= days)

  console.log(`${people}명이 하루 ${MINUTES_PER_DAY}분씩 ${days}일 동안 한 결과의 중간값\n`)
  console.log(`| | ${marks.map((d) => `${d}일`).join(' | ')} | 하루 평균 | 가장 오래 막힘 |`)
  console.log(`|---|${marks.map(() => '---|').join('')}---|---|`)
  for (const [mode, { name }] of Object.entries(MODES)) {
    console.log(`| ${name} | ${marks.map((d) => stageAt(mode, d)).join(' | ')} | ${perDay(mode).toFixed(2)} | ${Math.round(stuck(mode))}시간 |`)
  }
  console.log(`\n미션 없이 하루 넘게 막힌 적이 있는 사람: ${people}명 중 ${long}명\n`)
  const checks = [
    ['미션 없이 하루 2~3스테이지', perDay('none'), 2, 3],
    ['미션을 다 하고 뽑으면 1.7~2.3배', perDay('gacha') / perDay('none'), 1.7, 2.3],
    ['미션을 다 하고 방치를 사면 1.7~2.3배', perDay('idle') / perDay('none'), 1.7, 2.3],
    ['한 스테이지에 막히는 시간은 24시간까지', Math.round(stuck('none')), 0, 24],
    ['한 판은 1배속으로 3~5분', median(results.flatMap((r) => r.wonMinutes)), 3, 5],
  ]
  for (const [name, value, min, max] of checks) {
    const ok = value >= min && value <= max
    if (!ok) process.exitCode = 1
    console.log(`${ok ? '통과' : '벗어남'}  ${name}: ${Number(value.toFixed(2))}`)
  }
}

function median(values) {
  const sorted = values.toSorted((a, b) => a - b)
  return sorted[sorted.length >> 1]
}
