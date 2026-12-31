// 빌드한 파일(dist)을 서버 코드 하나에 담아 dist-worker에 내보낸다. `npm run deploy`가 부른다
import { createHash } from 'node:crypto'
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const OUT = 'dist-worker'
const names = readdirSync('dist', { recursive: true }).filter((f) => statSync(join('dist', f)).isFile()).map((f) => f.replaceAll('\\', '/')).sort()
if (!names.includes('index.html') || !names.includes('sw.js')) throw new Error('dist가 비었다. 먼저 npm run build를 돌린다')

rmSync(OUT, { recursive: true, force: true })
mkdirSync(join(OUT, 'files'), { recursive: true })
const imports = []
const entries = []
names.forEach((name, i) => {
  const from = join('dist', name)
  // 확장자가 bin이면 wrangler가 내용을 그대로(ArrayBuffer) 담는다
  cpSync(from, join(OUT, 'files', `${i}.bin`))
  imports.push(`import f${i} from './files/${i}.bin'`)
  entries.push(`  ${JSON.stringify(name)}: { body: f${i}, hash: '${createHash('sha256').update(readFileSync(from)).digest('hex').slice(0, 16)}' },`)
})
writeFileSync(join(OUT, 'index.js'), `import { handle } from '../hosting/worker.ts'
${imports.join('\n')}

const files = {
${entries.join('\n')}
}

export default { fetch: (request, env) => handle(request, files, env.DB, Date.now()) }
`)
console.log(`파일 ${names.length}개를 ${OUT}에 담았다`)
