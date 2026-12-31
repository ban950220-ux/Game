/** 모의 플레이 코드(src/sim)를 묶어 여러 코어에서 나눠 돌린다. */
import { mkdtemp, rm } from 'node:fs/promises'
import { availableParallelism } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'

if (!isMainThread) {
  const module = await import(pathToFileURL(workerData.module).href)
  parentPort.on('message', ({ i, job }) => parentPort.postMessage({ i, result: module[workerData.name](job) }))
  parentPort.postMessage(null)
}

/** src/sim/<file>.ts의 name(job)을 일마다 부르고, 결과를 jobs와 같은 순서로 준다. */
export async function runSim(file, name, jobs) {
  const { build } = await import('vite')
  const root = fileURLToPath(new URL('..', import.meta.url))
  const outDir = await mkdtemp(join(root, 'node_modules/.sim-'))
  try {
    await build({
      root, configFile: false, logLevel: 'error',
      build: { ssr: `src/sim/${file}.ts`, outDir, rollupOptions: { output: { entryFileNames: 'sim.mjs' } } },
    })
    const results = []
    let next = 0
    // 코어 하나는 남겨 둔다
    await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, () => new Promise((resolve, reject) => {
      const worker = new Worker(fileURLToPath(import.meta.url), { workerData: { module: join(outDir, 'sim.mjs'), name } })
      worker.on('error', reject)
      worker.on('message', (done) => {
        if (done) results[done.i] = done.result
        if (next < jobs.length) worker.postMessage({ i: next, job: jobs[next++] })
        else worker.terminate().then(resolve)
      })
    })))
    return results
  } finally {
    await rm(outDir, { recursive: true })
  }
}

export function median(values) {
  const sorted = values.toSorted((a, b) => a - b)
  return sorted[sorted.length >> 1]
}
