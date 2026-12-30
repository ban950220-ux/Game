import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

/** `vite build --mode single`: 인터넷 없이 파일 하나로 열어볼 수 있게 모두 index.html에 담는다. */
export default defineConfig(({ mode }) => {
  const single = mode === 'single'
  return {
    base: './',
    plugins: [single ? inlineEverything() : installable()],
    publicDir: single ? false : 'public',
    build: single ? { outDir: 'dist-single', assetsInlineLimit: Number.MAX_SAFE_INTEGER } : {},
    test: { include: ['tests/**/*.test.ts'] },
  }
})

/** 홈 화면에 추가할 수 있게 하고, 모든 파일을 받아 두는 sw.js를 만든다. */
function installable(): Plugin {
  return {
    name: 'installable',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: () => [
      { tag: 'link', attrs: { rel: 'manifest', href: './manifest.webmanifest' } },
      { tag: 'link', attrs: { rel: 'icon', href: './icons/icon-192.png' } },
      { tag: 'link', attrs: { rel: 'apple-touch-icon', href: './icons/apple-touch-180.png' } },
    ],
    generateBundle(_, bundle) {
      const hash = createHash('sha256')
      const files: string[] = []
      for (const [name, file] of Object.entries(bundle)) {
        hash.update(name).update(file.type === 'chunk' ? file.code : file.source)
        // 요즘 브라우저는 woff2만 쓴다. 같은 글꼴의 옛 형식까지 받아 두지 않는다
        if (name !== 'index.html' && !name.endsWith('.woff')) files.push(name)
      }
      for (const name of ['manifest.webmanifest', ...readdirSync('public/icons').map((n) => `icons/${n}`)]) {
        hash.update(readFileSync(`public/${name}`))
        files.push(name)
      }
      const html = bundle['index.html']
      if (html?.type !== 'asset') throw new Error('index.html이 없다')
      const entries = files.filter((name) => String(html.source).includes(name) && name.startsWith('assets/'))
      if (entries.length === 0) throw new Error('첫 화면이 부르는 파일을 찾지 못했다')
      const source = readFileSync('src/sw.js', 'utf8')
      const values = `const VERSION = '${hash.digest('hex').slice(0, 12)}'\nconst ENTRIES = ${JSON.stringify(entries)}\nconst FILES = ${JSON.stringify(files)}\n`
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: values + source })
    },
  }
}

function inlineEverything(): Plugin {
  return {
    name: 'inline-everything',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = bundle['index.html']
      if (html?.type !== 'asset') throw new Error('index.html이 없다')
      let page = String(html.source).replace(/<script type="module".*?<\/script>|<link rel="stylesheet".*?>/g, '')
      for (const [name, file] of Object.entries(bundle)) {
        if (name === 'index.html') continue
        const put = (tag: string) => { page = page.replace('</body>', () => `${tag}</body>`) }
        if (file.type === 'chunk') put(`<script type="module">${file.code.replaceAll('</script', '<\\/script')}</script>`)
        else if (name.endsWith('.css')) put(`<style>${String(file.source)}</style>`)
        else throw new Error(`담지 못한 파일: ${name}`)
        delete bundle[name]
      }
      html.source = page
    },
  }
}
